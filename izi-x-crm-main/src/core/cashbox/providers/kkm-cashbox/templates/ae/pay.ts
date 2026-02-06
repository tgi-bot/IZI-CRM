import type { ReceiptTemplate } from '../../api/types';

const TEMPLATE: ReceiptTemplate = {
  header: `#Header{
1|>#2#<{ReceiptTitle}
2|>#1#<Organization: {OrganizationName}
3|>#1#<Address: {AddressSettle}
4|>#1#<Club: {ClubName}
0|<<->>>
5|>#1#<Date: {DateCheck} {Time}
6|>#1#<{IdLabel}: {IdValue}
7|>#1#<Client: {ClientName}
8|>#1#<Phone: {ClientPhone}
0|<<->>>
}`,
  register: `#Register{
{Body}
}`,
  footer: `#Footer{
0|<<->>>
1|>#2#<{TotalLabel}: {Total}
2|>#1#<Payment method: {PaymentMethod}
3|>#1#<Thank you for your purchase!
}`,
};

export function getPayTemplate(): ReceiptTemplate {
  return TEMPLATE;
}
