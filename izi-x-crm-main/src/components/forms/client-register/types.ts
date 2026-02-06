export interface CreateClientFormState {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  groupIds: string[];
  note: string;
  errors: CreateClientFormValidationErrors;
}

export interface CreateClientFormValidationErrors {
  firstName?: string;
  phone?: string;
  email?: string;
}

export const EMPTY_CREATE_CLIENT_FORM: CreateClientFormState = {
  firstName: '',
  lastName: '',
  phone: '',
  email: '',
  groupIds: [],
  note: '',
  errors: {},
};
