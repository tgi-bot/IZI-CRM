import React, { useState } from 'react';
import type { FC } from 'react';
import { ChevronUp } from 'lucide-react';
import { Tag } from 'antd';
import { FieldDescription } from '@/src/components';
import type { ClubFeature } from '@graphql/generated/graphql';

export interface FeaturesCellViewProps {
  features: ClubFeature[];
  getFeatureLabel: (feature: ClubFeature) => string;
  noLabel: string;
}
/**
 * FeaturesCellView
 *
 * Responsibilities:
 * - Render club features with expandable list
 * - Shows first feature by default, expands to show all on click
 */
export const FeaturesCellView: FC<FeaturesCellViewProps> = ({
  features,
  getFeatureLabel,
  noLabel,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  if (features.length === 0) {
    return <FieldDescription>{noLabel}</FieldDescription>;
  }

  const visibleFeatures = isExpanded ? features : features.slice(0, 1);
  const remainingCount = features.length - 1;

  return (
    <div className="flex flex-wrap gap-1">
      {visibleFeatures.map((feature, idx) => (
        <Tag key={idx}>{getFeatureLabel(feature)}</Tag>
      ))}
      {features.length > 1 && (
        <Tag
          variant="outlined"
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded(!isExpanded);
          }}
        >
          {isExpanded ? <ChevronUp size={16} className="shrink-0" /> : `+${remainingCount}`}
        </Tag>
      )}
    </div>
  );
};
