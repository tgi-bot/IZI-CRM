export enum BarOrderProcessingAction {
  Deliver = 'deliver',
  Revert = 'revert',
  MarkPrepared = 'markPrepared',
  RevertPrepared = 'revertPrepared',
  TakeToWork = 'takeToWork',
  ReturnToPending = 'returnToPending',
  DeliverAll = 'deliverAll',
  ConfirmIssued = 'confirmIssued',
}
