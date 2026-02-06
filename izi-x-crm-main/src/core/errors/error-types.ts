import { ErrorCodes } from '@graphql/generated/graphql';
import type { MessageKey } from '@/src/generated/messages';

/**
 * Error types enum
 * Defines different categories of errors that can occur in the application
 */
export enum ErrorType {
  /** Network error - no internet connection or network issues */
  NETWORK = 'NETWORK',
  /** GraphQL error with error code from ErrorCodes enum */
  GRAPHQL = 'GRAPHQL',
  /** Server error - HTTP 4xx, 5xx errors */
  SERVER = 'SERVER',
  /** Unknown error - unclassified error */
  UNKNOWN = 'UNKNOWN',
}
/**
 * Configuration mapping ErrorCodes to error message keys
 */
export const ERROR_CODES_CONFIG: Record<ErrorCodes, MessageKey> = {
  [ErrorCodes.AlreadyDelivered]: 'errors.server.graphql.alreadydelivered',
  [ErrorCodes.AlreadyPrepared]: 'errors.server.graphql.alreadyprepared',
  [ErrorCodes.ComboNotAvailable]: 'errors.server.graphql.combonotavailable',
  [ErrorCodes.ComboContainsDeletedItems]: 'errors.server.graphql.combocontainsdeleteditems',
  [ErrorCodes.CountryNotSupported]: 'errors.server.graphql.countrynotsupported',
  [ErrorCodes.DeviceAlreadyRegistered]: 'errors.server.graphql.devicealreadyregistered',
  [ErrorCodes.DeviceNameAlreadyExists]: 'errors.server.graphql.devicenamealreadyexists',
  [ErrorCodes.DeviceNotAvailable]: 'errors.server.graphql.devicenotavailable',
  [ErrorCodes.DevicePairingCodeExpired]: 'errors.server.graphql.devicepairingcodeexpired',
  [ErrorCodes.DevicePairingCodeInvalid]: 'errors.server.graphql.devicepairingcodeinvalid',
  [ErrorCodes.DeviceZoneMismatch]: 'errors.server.graphql.devicezonemismatch',
  [ErrorCodes.DeviceHoldNotActive]: 'errors.server.graphql.deviceholdnotactive',
  [ErrorCodes.DeviceHoldOverlap]: 'errors.server.graphql.deviceholdoverlap',
  [ErrorCodes.DuplicateEmail]: 'errors.server.graphql.duplicateemail',
  [ErrorCodes.DuplicatePhone]: 'errors.server.graphql.duplicatephone',
  [ErrorCodes.EmptyOrder]: 'errors.server.graphql.emptyorder',
  [ErrorCodes.InsufficientBalance]: 'errors.server.graphql.insufficientbalance',
  [ErrorCodes.InsufficientStock]: 'errors.server.graphql.insufficientstock',
  [ErrorCodes.InvalidCredentials]: 'errors.server.graphql.invalidcredentials',
  [ErrorCodes.InvalidDateTimeRange]: 'errors.server.graphql.invaliddatetimerange',
  [ErrorCodes.InvalidGroup]: 'errors.server.graphql.invalidgroup',
  [ErrorCodes.InvalidInput]: 'errors.server.graphql.invalidinput',
  [ErrorCodes.InvalidOrderStatus]: 'errors.server.graphql.invalidorderstatus',
  [ErrorCodes.NoPendingInvite]: 'errors.server.graphql.nopendinginvite',
  [ErrorCodes.NotDelivered]: 'errors.server.graphql.notdelivered',
  [ErrorCodes.NotPending]: 'errors.server.graphql.notpending',
  [ErrorCodes.NotPrepared]: 'errors.server.graphql.notprepared',
  [ErrorCodes.NotPreparedProduct]: 'errors.server.graphql.notpreparedproduct',
  [ErrorCodes.NotPreparing]: 'errors.server.graphql.notpreparing',
  [ErrorCodes.NotFound]: 'errors.server.graphql.notfound',
  [ErrorCodes.OrderAlreadyPaid]: 'errors.server.graphql.orderalreadypaid',
  [ErrorCodes.OtpExpired]: 'errors.server.graphql.otpexpired',
  [ErrorCodes.OtpInvalid]: 'errors.server.graphql.otpinvalid',
  [ErrorCodes.OtpServiceUnavailable]: 'errors.server.graphql.otpserviceunavailable',
  [ErrorCodes.PlayerGroupNameDuplicate]: 'errors.server.graphql.playergroupnameduplicate',
  [ErrorCodes.RoleInUse]: 'errors.server.graphql.roleinuse',
  [ErrorCodes.SessionAlreadyEnded]: 'errors.server.graphql.sessionalreadyended',
  [ErrorCodes.SessionAlreadyStarted]: 'errors.server.graphql.sessionalreadystarted',
  [ErrorCodes.SessionDeviceNotActive]: 'errors.server.graphql.sessiondevicenotactive',
  [ErrorCodes.SessionNotStarted]: 'errors.server.graphql.sessionnotstarted',
  [ErrorCodes.SignUpRequired]: 'errors.server.graphql.signuprequired',
  [ErrorCodes.TagInvalidAccountType]: 'errors.server.graphql.taginvalidaccounttype',
  [ErrorCodes.TagInvalidDirection]: 'errors.server.graphql.taginvaliddirection',
  [ErrorCodes.TagInvalidSubject]: 'errors.server.graphql.taginvalidsubject',
  [ErrorCodes.TagInvalidType]: 'errors.server.graphql.taginvalidtype',
  [ErrorCodes.TagNotFound]: 'errors.server.graphql.tagnotfound',
  [ErrorCodes.TagWrongOrganization]: 'errors.server.graphql.tagwrongorganization',
  [ErrorCodes.TariffPriceNotFound]: 'errors.server.graphql.tariffpricenotfound',
  [ErrorCodes.TariffUsedInCombos]: 'errors.server.graphql.tariffusedincombos',
  [ErrorCodes.TariffFixedDateExpired]: 'errors.server.graphql.tarifffixeddateexpired',
  [ErrorCodes.TxCashShiftNotAllowed]: 'errors.server.graphql.txcashshiftnotallowed',
  [ErrorCodes.TxExternalPaymentNotAllowed]: 'errors.server.graphql.txexternalpaymentnotallowed',
  [ErrorCodes.TxInvalidCreditAccount]: 'errors.server.graphql.txinvalidcreditaccount',
  [ErrorCodes.TxInvalidDebitAccount]: 'errors.server.graphql.txinvaliddebitaccount',
  [ErrorCodes.TxInvalidSubject]: 'errors.server.graphql.txinvalidsubject',
  [ErrorCodes.TxReasonNotAllowed]: 'errors.server.graphql.txreasonnotallowed',
  [ErrorCodes.TxReasonRequired]: 'errors.server.graphql.txreasonrequired',
  [ErrorCodes.TxRelatedTxNotAllowed]: 'errors.server.graphql.txrelatedtxnotallowed',
  [ErrorCodes.TxSubjectIdRequired]: 'errors.server.graphql.txsubjectidrequired',
  [ErrorCodes.TxSubjectNotAllowed]: 'errors.server.graphql.txsubjectnotallowed',
  [ErrorCodes.TxSubjectRequired]: 'errors.server.graphql.txsubjectrequired',
  [ErrorCodes.Unauthorized]: 'errors.server.graphql.unauthorized',
  [ErrorCodes.UnverifiedEmail]: 'errors.server.graphql.unverifiedemail',
};
