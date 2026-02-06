import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useTheme } from '@/src/core';
import { Button } from '@/src/components';
import { useIntl } from 'react-intl';
import { Navigation, Search, X } from 'lucide-react';
import { logger } from '@/src/core';

/**
 * MapComponent props
 */
export interface MapProps {
  /** Initial coordinates [lon, lat] */
  coordinates?: [number, number];
  /** Callback when coordinates change */
  onCoordinatesChange: (coords: [number, number]) => void;
  /** Disabled state */
  disabled?: boolean;
  /** Show geolocation button */
  showGeolocation?: boolean;
  /** Map height (default: 400px) */
  height?: string;
}

/**
 * Google Maps API types
 */
interface GoogleMapsWindow extends Window {
  google?: {
    maps: {
      Map: new (element: HTMLElement, options: unknown) => GoogleMap;
      Marker: new (options: unknown) => GoogleMarker;
      places?: {
        AutocompleteService: new () => GoogleAutocompleteService;
        PlacesService: new (mapOrDiv: GoogleMap | HTMLDivElement) => GooglePlacesService;
        Place?: new (options: { id: string }) => GooglePlace;
      };
      event: {
        clearInstanceListeners: (instance: unknown) => void;
      };
      Animation: {
        DROP: unknown;
      };
    };
  };
  gm_authFailure?: () => void;
}

interface GoogleMap {
  setCenter: (center: { lat: number; lng: number }) => void;
  setZoom: (zoom: number) => void;
  panTo: (center: { lat: number; lng: number }) => void;
  getCenter: () => { lat: () => number; lng: () => number } | null;
  addListener: (event: string, handler: (e: unknown) => void) => void;
}

interface GoogleMarker {
  setMap: (map: GoogleMap | null) => void;
  setPosition: (position: { lat: number; lng: number }) => void;
}

interface GoogleAutocompleteService {
  getPlacePredictions: (
    request: { input: string; types?: string[] },
    callback: (predictions: GoogleAutocompletePrediction[] | null, status: string) => void
  ) => void;
}

interface GooglePlacesService {
  getDetails: (
    request: { placeId: string; fields: string[] },
    callback: (place: GooglePlaceDetails | null, status: string) => void
  ) => void;
}

interface GoogleAutocompletePrediction {
  description: string;
  place_id: string;
}

interface GooglePlaceDetails {
  formatted_address?: string;
  geometry?: {
    location: {
      lat: () => number;
      lng: () => number;
    };
  };
}

interface GooglePlace {
  location?: {
    lat: () => number;
    lng: () => number;
  };
  formattedAddress?: string;
  fetchFields: (options: { fields: string[] }) => Promise<void>;
}

/**
 * Map component using Google Maps API
 *
 * Required Google Cloud APIs:
 * - Maps JavaScript API (for map display)
 * - Geocoding API (for address lookup and reverse geocoding)
 * - Places API (for address autocomplete)
 *
 * To enable these APIs:
 * 1. Go to Google Cloud Console (https://console.cloud.google.com/)
 * 2. Select your project
 * 3. Navigate to "APIs & Services" > "Library"
 * 4. Enable the required APIs listed above
 * 5. Ensure your API key has the necessary permissions
 *
 * Note: This component uses:
 * - Marker API (legacy but stable and working, same approach as geogemini-insights)
 * - Autocomplete (deprecated, will be migrated to PlaceAutocompleteElement)
 */
export function Map({
  coordinates,
  onCoordinatesChange,
  disabled = false,
  showGeolocation = true,
  height = '400px',
}: MapProps): ReactNode {
  const { theme } = useTheme();
  const intl = useIntl();
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<GoogleMap | null>(null);
  const markerRef = useRef<GoogleMarker | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const blurTimeoutRef = useRef<number | null>(null);
  const autocompleteServiceRef = useRef<GoogleAutocompleteService | null>(null);
  const placesServiceRef = useRef<GooglePlacesService | null>(null);
  const [isMapsApiLoaded, setIsMapsApiLoaded] = useState(false);
  const [isMapReady, setIsMapReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [predictions, setPredictions] = useState<Array<{ placeId: string; description: string }>>(
    []
  );
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isGeolocating, setIsGeolocating] = useState(false);

  // Store callbacks in refs to prevent infinite loops
  const onCoordinatesChangeRef = useRef(onCoordinatesChange);

  // Update refs when callbacks change
  useEffect(() => {
    onCoordinatesChangeRef.current = onCoordinatesChange;
  }, [onCoordinatesChange]);

  // Get Google Maps API key from environment (memoized to prevent re-renders)
  const googleMapsApiKey = useMemo(() => import.meta.env.VITE_GOOGLE_MAPS_API_KEY, []);

  /**
   * Load Google Maps API script
   */
  useEffect(() => {
    if (!googleMapsApiKey || isMapsApiLoaded) {
      return;
    }

    // Check if script already exists
    const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');

    if (existingScript) {
      // Wait a bit to ensure API is fully loaded
      setTimeout(() => {
        const google = (window as GoogleMapsWindow).google;

        // Check that Map constructor is available
        if (google?.maps?.Map) {
          setIsMapsApiLoaded(true);
        } else {
          // Retry if Map is not yet available
          setTimeout(() => {
            const retryGoogle = (window as GoogleMapsWindow).google;

            if (retryGoogle?.maps?.Map) {
              setIsMapsApiLoaded(true);
            }
          }, 200);
        }
      }, 100);

      return;
    }

    // Set up auth failure handler
    const authFailureHandler = (): void => {
      logger.warn(
        'Google Maps authentication failed',
        'Map',
        new Error('Google Maps API authentication failed')
      );
      setIsMapsApiLoaded(false);
    };

    (window as GoogleMapsWindow).gm_authFailure = authFailureHandler;

    const script = document.createElement('script');

    script.src = `https://maps.googleapis.com/maps/api/js?key=${googleMapsApiKey}&libraries=places,marker&loading=async`;
    script.async = true;
    script.defer = true;
    script.onload = (): void => {
      // Add small delay to ensure API is fully initialized
      setTimeout(() => {
        const google = (window as GoogleMapsWindow).google;

        // Check that Map constructor is available
        if (google?.maps?.Map) {
          setIsMapsApiLoaded(true);
        } else {
          // Retry if Map is not yet available
          setTimeout(() => {
            const retryGoogle = (window as GoogleMapsWindow).google;

            if (retryGoogle?.maps?.Map) {
              setIsMapsApiLoaded(true);
            }
          }, 200);
        }
      }, 50);
    };

    script.onerror = (): void => {
      logger.warn(
        'Failed to load Google Maps script',
        'Map',
        new Error('Google Maps script loading failed')
      );
      setIsMapsApiLoaded(false);
    };

    document.head.appendChild(script);

    return (): void => {
      if ((window as GoogleMapsWindow).gm_authFailure) {
        delete (window as GoogleMapsWindow).gm_authFailure;
      }
    };
  }, [googleMapsApiKey, isMapsApiLoaded]);

  /**
   * Initialize map when API is loaded
   */
  useEffect(() => {
    if (!isMapsApiLoaded || !mapRef.current || googleMapRef.current || disabled) {
      return;
    }

    let cancelled = false;
    let retryTimeoutId: number | null = null;

    // Defer init to avoid React 19 StrictMode double-invocation issues in dev.
    const timeoutId = window.setTimeout(() => {
      if (cancelled) {
        return;
      }

      const el = mapRef.current;

      // Element must exist and be connected to DOM
      if (!el || !el.isConnected || googleMapRef.current || !isMapsApiLoaded) {
        return;
      }

      const google = (window as GoogleMapsWindow).google;

      // Check that Map constructor is available
      if (!google?.maps?.Map) {
        return;
      }

      // Ensure DOM element is ready and visible
      if (!el.offsetParent && el.offsetWidth === 0) {
        // Element might not be visible yet, retry after a short delay
        retryTimeoutId = window.setTimeout(() => {
          if (cancelled) {
            return;
          }

          const retryEl = mapRef.current;
          const retryGoogle = (window as GoogleMapsWindow).google;

          if (!retryEl || !retryEl.isConnected || googleMapRef.current || !isMapsApiLoaded) {
            return;
          }

          if (retryGoogle?.maps?.Map) {
            initializeMap(retryGoogle, retryEl);
          }
        }, 100);

        return;
      }

      initializeMap(google, el);
    }, 0);

    // eslint-disable-next-line react-hooks/exhaustive-deps
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);

      if (retryTimeoutId) {
        window.clearTimeout(retryTimeoutId);
      }

      setIsMapReady(false);
    };
  }, [isMapsApiLoaded, disabled, theme]);

  /**
   * Initialize map instance
   */
  const initializeMap = (
    google: NonNullable<GoogleMapsWindow['google']>,
    el: HTMLDivElement
  ): void => {
    // Guard against StrictMode / async timing: element may be detached by the time this runs.
    if (!el.isConnected || googleMapRef.current) {
      return;
    }

    // Double-check that Map constructor is available
    if (!google.maps?.Map || typeof google.maps.Map !== 'function') {
      logger.warn('Google Maps Map constructor is not available', 'Map');

      return;
    }

    // Determine initial center
    const initialCenter = coordinates
      ? { lat: coordinates[1], lng: coordinates[0] }
      : { lat: 20, lng: 0 };

    // Create map (simple approach like geogemini-insights)
    googleMapRef.current = new google.maps.Map(el, {
      center: initialCenter,
      zoom: coordinates ? 15 : 2,
      disableDefaultUI: false,
      zoomControl: false,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      clickableIcons: false,
      styles: [],
    });

    setIsMapReady(true);

    // Handle map click
    googleMapRef.current.addListener('click', (e: unknown): void => {
      const event = e as { latLng?: { lat: () => number; lng: () => number } };

      if (disabled || !event.latLng) {
        return;
      }

      const lat = event.latLng.lat();
      const lng = event.latLng.lng();

      // Update coordinates
      onCoordinatesChangeRef.current([lng, lat]);
    });
  };

  /**
   * Update marker when coordinates change (simple approach like geogemini-insights)
   */
  useEffect(() => {
    if (!isMapReady || !googleMapRef.current || !coordinates || !isMapsApiLoaded) {
      return;
    }

    const google = (window as GoogleMapsWindow).google;

    if (!google?.maps) {
      return;
    }

    const position = { lat: coordinates[1], lng: coordinates[0] };

    // Pan to position if significantly different (like geogemini-insights)
    const currentCenter = googleMapRef.current.getCenter?.();

    if (!currentCenter) {
      // Map may not be fully initialized yet (getCenter() can return null)
      googleMapRef.current.panTo(position);
      googleMapRef.current.setZoom(15);
    } else {
      const dist = Math.sqrt(
        Math.pow(currentCenter.lat() - position.lat, 2) +
          Math.pow(currentCenter.lng() - position.lng, 2)
      );

      if (dist > 0.001) {
        googleMapRef.current.panTo(position);
        googleMapRef.current.setZoom(15);
      }
    }

    // Simple marker update: remove old and create new (like geogemini-insights)
    if (markerRef.current) {
      markerRef.current.setMap(null);
    }

    markerRef.current = new google.maps.Marker({
      position,
      map: googleMapRef.current,
      animation: google.maps.Animation.DROP,
    });
  }, [coordinates, isMapsApiLoaded, isMapReady]);

  /**
   * Initialize Places services (no pac-container dropdown).
   */
  useEffect(() => {
    if (!isMapsApiLoaded || disabled) {
      return;
    }

    const google = (window as GoogleMapsWindow).google;

    if (!google?.maps?.places?.AutocompleteService) {
      return;
    }

    if (!autocompleteServiceRef.current) {
      autocompleteServiceRef.current = new google.maps.places.AutocompleteService();
    }

    if (!placesServiceRef.current) {
      const hasNewPlaceApi = !!google.maps.places?.Place;

      // Prefer new Place API; keep PlacesService only as a compatibility fallback.
      if (!hasNewPlaceApi && google.maps.places?.PlacesService) {
        const map = googleMapRef.current;

        placesServiceRef.current = new google.maps.places.PlacesService(
          map ?? document.createElement('div')
        );
      }
    }
  }, [disabled, isMapsApiLoaded]);

  /**
   * Fetch autocomplete predictions for custom dropdown.
   */
  useEffect(() => {
    if (!isMapsApiLoaded || disabled) {
      return;
    }

    if (!autocompleteServiceRef.current) {
      return;
    }

    const query = searchQuery.trim();

    if (!query) {
      setPredictions([]);

      return;
    }

    const timeoutId = window.setTimeout(() => {
      autocompleteServiceRef.current?.getPlacePredictions(
        { input: query, types: ['address'] },
        (results, status) => {
          if (status !== 'OK' || !results) {
            setPredictions([]);

            return;
          }

          setPredictions(
            results.slice(0, 8).map((p) => ({
              placeId: p.place_id,
              description: p.description,
            }))
          );
        }
      );
    }, 200);

    return () => window.clearTimeout(timeoutId);
  }, [disabled, isMapsApiLoaded, searchQuery]);

  const selectPrediction = useCallback((placeId: string, description: string): void => {
    setSearchQuery(description);
    setPredictions([]);
    setIsDropdownOpen(false);

    const google = (window as GoogleMapsWindow).google;
    const PlaceCtor = google?.maps?.places?.Place;

    // Prefer new Place API to avoid PlacesService deprecation warning.
    if (PlaceCtor) {
      const place = new PlaceCtor({ id: placeId });

      void place
        .fetchFields({ fields: ['location', 'formattedAddress'] })
        .then(() => {
          if (!place.location) {
            return;
          }

          const lat = place.location.lat();
          const lng = place.location.lng();

          onCoordinatesChangeRef.current([lng, lat]);
        })
        .catch(() => {
          // ignore - error handling is done elsewhere / user can retry by selecting again
        });

      return;
    }

    const service = placesServiceRef.current;

    if (!service) {
      return;
    }

    service.getDetails({ placeId, fields: ['geometry', 'formatted_address'] }, (place, status) => {
      if (status !== 'OK' || !place?.geometry?.location) {
        return;
      }

      const lat = place.geometry.location.lat();
      const lng = place.geometry.location.lng();

      onCoordinatesChangeRef.current([lng, lat]);
    });
  }, []);

  /**
   * Handle geolocation
   */
  const handleGeolocation = useCallback((): void => {
    if (disabled || !navigator.geolocation) {
      return;
    }

    setIsGeolocating(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        onCoordinatesChangeRef.current([lng, lat]);

        setIsGeolocating(false);
      },
      () => {
        setIsGeolocating(false);
      }
    );
  }, [disabled]);

  if (!googleMapsApiKey) {
    return (
      <div
        className="flex items-center justify-center rounded-xl border border-border bg-card"
        style={{ height }}
      >
        <p className="text-sm text-muted-foreground">
          {intl.formatMessage({ id: 'map.apiKeyMissing' })}
        </p>
      </div>
    );
  }

  return (
    <div
      className="relative w-full rounded-xl overflow-hidden border border-border bg-card"
      style={{ height }}
    >
      {/* Search bar */}
      {!disabled && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 w-full max-w-md px-4 z-[1000]">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
              <Search size={18} className="text-muted-foreground" />
            </div>
            <input
              ref={searchInputRef}
              type="text"
              placeholder={intl.formatMessage({ id: 'map.searchPlaceholder' })}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onFocus={() => {
                if (blurTimeoutRef.current) {
                  window.clearTimeout(blurTimeoutRef.current);
                  blurTimeoutRef.current = null;
                }

                setIsDropdownOpen(true);
              }}
              onBlur={() => {
                blurTimeoutRef.current = window.setTimeout(() => {
                  setIsDropdownOpen(false);
                }, 150);
              }}
              className="block w-full pl-10 pr-10 py-2.5 rounded-xl border border-input bg-background text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
              disabled={!isMapsApiLoaded}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setPredictions([]);
                }}
                className="absolute inset-y-0 right-0 pr-3 flex items-center z-10 hover:opacity-70 transition-opacity"
              >
                <X size={18} className="text-muted-foreground" />
              </button>
            )}

            {isMapsApiLoaded && isDropdownOpen && predictions.length > 0 && (
              <div className="absolute mt-2 w-full rounded-xl border border-border bg-background shadow-lg overflow-hidden z-[1001]">
                <div className="max-h-64 overflow-auto">
                  {predictions.map((p) => (
                    <button
                      key={p.placeId}
                      type="button"
                      className="w-full text-left px-4 py-3 text-sm hover:bg-accent hover:text-accent-foreground transition-colors"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => selectPrediction(p.placeId, p.description)}
                    >
                      {p.description}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Map container */}
      {!isMapsApiLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-background z-50">
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-muted-foreground">
              {intl.formatMessage({ id: 'map.loading' })}
            </p>
          </div>
        </div>
      )}
      <div ref={mapRef} className="w-full h-full" />

      {/* Geolocation button */}
      {showGeolocation && !disabled && (
        <div className="absolute bottom-4 left-4 z-[1000]">
          <Button
            type="button"
            variant="secondary"
            size="icon"
            onClick={handleGeolocation}
            disabled={isGeolocating || !isMapsApiLoaded}
            className="shadow-lg bg-background/90 hover:bg-background border border-border backdrop-blur-sm"
            title={intl.formatMessage({ id: 'map.geolocation' })}
          >
            {isGeolocating ? (
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
            ) : (
              <Navigation size={18} />
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
