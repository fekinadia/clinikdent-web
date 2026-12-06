import { api, apiPublic } from './client';
import type {
  AuthResponse,
  Patient,
  PatientWithDetails,
  PaginatedPatients,
  PatientRecall,
  Appointment,
  CalendarEvent,
  Treatment,
  ToothState,
  FinancialSummary,
  Medication,
  Prescription,
  PrescriptionItem,
  PatientDocument,
  DocumentType,
  CabinetMe,
  Role,
} from '@/types';

export type { Prescription, PrescriptionItem, PatientDocument, DocumentType, CabinetMe };

// ===== AUTH =====
export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { email, password }).then((r) => r.data),

  register: (data: {
    email: string;
    password: string;
    nom: string;
    prenom: string;
    nomCabinet: string;
  }) => api.post<AuthResponse>('/auth/register', data).then((r) => r.data),

  // Volet "changer mon mot de passe" (2026-09-21).
  changePassword: (currentPassword: string, newPassword: string) =>
    api
      .patch<{ success: boolean }>('/auth/change-password', { currentPassword, newPassword })
      .then((r) => r.data),
};

// ===== PATIENTS =====
export const patientsApi = {
  list: (params?: {
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: 'nom' | 'numeroDossier' | 'createdAt';
    sortOrder?: 'asc' | 'desc';
    estProspect?: 'true' | 'false';
  }) => api.get<PaginatedPatients>('/patients', { params }).then((r) => r.data),

  get: (id: number) =>
    api.get<PatientWithDetails>(`/patients/${id}`).then((r) => r.data),

  create: (data: Partial<Patient>) =>
    api.post<Patient>('/patients', data).then((r) => r.data),

  update: (id: number, data: Partial<Patient>) =>
    api.patch<Patient>(`/patients/${id}`, data).then((r) => r.data),

  // Rappels WhatsApp (2026-10-23) : sans retirer le statut prospect (contrairement à update).
  updateLangueMessages: (id: number, langueMessages: 'fr' | 'ar') =>
    api
      .patch<{ id: number; langueMessages: 'fr' | 'ar' }>(`/patients/${id}/langue-messages`, { langueMessages })
      .then((r) => r.data),

  delete: (id: number) => api.delete(`/patients/${id}`).then((r) => r.data),

  stats: () => api.get<{ total: number; ceMois: number }>('/patients/stats').then((r) => r.data),

  recalls: (months?: number) =>
    api
      .get<PatientRecall[]>('/patients/recalls', { params: months ? { months } : undefined })
      .then((r) => r.data),
};

// ===== APPOINTMENTS =====
export const appointmentsApi = {
  list: (params?: { dateDebut?: string; dateFin?: string; patientId?: number }) =>
    api.get<Appointment[]>('/appointments', { params }).then((r) => r.data),

  today: () => api.get<Appointment[]>('/appointments/today').then((r) => r.data),

  create: (data: {
    patientId: number;
    dateDebut: string;
    dateFin: string;
    typeId?: number;
    medecinId?: number;
    observation?: string;
  }) => api.post<Appointment>('/appointments', data).then((r) => r.data),

  update: (id: number, data: Partial<Appointment>) =>
    api.patch<Appointment>(`/appointments/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/appointments/${id}`).then((r) => r.data),

  // STEP 4 — endpoint dédié (idempotent côté backend) plutôt que
  // update(id, { statut: 'no_show' }) : validation métier spécifique et
  // création automatique de la relance de récupération.
  markNoShow: (id: number) =>
    api.post<Appointment>(`/appointments/${id}/no-show`).then((r) => r.data),
};

// ===== RAPPELS WHATSAPP « EN UN GESTE » (2026-10-23) =====
export interface RappelAppointment {
  id: number;
  dateDebut: string;
  dateFin: string;
  statut: string;
  rappelEnvoye: boolean;
  rappelEnvoyeAt: string | null;
  patient: { id: number; nom: string; prenom: string; gsm?: string | null; langueMessages: 'fr' | 'ar' };
  type?: { id: number; libelle: string } | null;
  medecin?: { id: number; nom: string; prenom: string } | null;
  rappelEnvoyeParUser?: { id: number; nom: string; prenom: string } | null;
}

export const rappelsApi = {
  // Bornes calculées dans le navigateur (heure du cabinet), le serveur étant en UTC.
  list: (debut: Date, fin: Date) =>
    api
      .get<RappelAppointment[]>('/appointments/rappels', {
        params: { debut: debut.toISOString(), fin: fin.toISOString() },
      })
      .then((r) => r.data),

  marquer: (id: number) =>
    api.post<RappelAppointment>(`/appointments/${id}/rappel`).then((r) => r.data),

  annuler: (id: number) =>
    api.delete<RappelAppointment>(`/appointments/${id}/rappel`).then((r) => r.data),
};

// ===== CALENDAR EVENTS (agenda sans patient) =====
export const calendarEventsApi = {
  list: (params?: { dateDebut?: string; dateFin?: string }) =>
    api.get<CalendarEvent[]>('/calendar-events', { params }).then((r) => r.data),

  create: (data: { titre: string; dateDebut: string; dateFin: string; medecinId?: number }) =>
    api.post<CalendarEvent>('/calendar-events', data).then((r) => r.data),

  update: (id: number, data: Partial<CalendarEvent>) =>
    api.patch<CalendarEvent>(`/calendar-events/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/calendar-events/${id}`).then((r) => r.data),
};

// ===== TREATMENTS =====
export const treatmentsApi = {
  byPatient: (patientId: number) =>
    api.get<Treatment[]>(`/patients/${patientId}/treatments`).then((r) => r.data),

  create: (data: any) => api.post<Treatment>('/treatments', data).then((r) => r.data),

  financialSummary: (patientId: number) =>
    api
      .get<FinancialSummary>(`/patients/${patientId}/financial-summary`)
      .then((r) => r.data),

  toothChart: (patientId: number) =>
    api.get<ToothState[]>(`/patients/${patientId}/tooth-chart`).then((r) => r.data),

  updateTooth: (patientId: number, dentNumero: number, etat: string, notes?: string) =>
    api
      .put<ToothState>(`/patients/${patientId}/tooth-chart`, {
        dentNumero,
        etat,
        notes,
      })
      .then((r) => r.data),

  recordPayment: (
    actId: number,
    data: {
      montant: number;
      modeReglement?: string;
      remarque?: string;
      // Caisse & chèques (2026-09-27) : pris en compte si modeReglement = 'cheque'
      numeroCheque?: string;
      banque?: string;
      dateEcheance?: string;
    },
  ) =>
    api.patch(`/treatments/acts/${actId}/payment`, data).then((r) => r.data),
};

// ===== PRESCRIPTIONS =====
export const prescriptionsApi = {
  byPatient: (patientId: number) =>
    api.get<Prescription[]>(`/patients/${patientId}/prescriptions`).then((r) => r.data),

  // Liste globale du cabinet, pour la page Documents (fusionnée avec
  // documentsApi.list — voir DocumentsPage.tsx).
  listAll: (params?: { search?: string; page?: number; limit?: number }) =>
    api
      .get<{ items: Prescription[]; total: number; page: number; pageCount: number }>(
        '/prescriptions',
        { params },
      )
      .then((r) => r.data),

  create: (data: {
    patientId: number;
    texteLibre?: string;
    dateEmission?: string;
    items?: { nomMedicament: string; posologie: string }[];
  }) => api.post<Prescription>('/prescriptions', { ...data, items: data.items ?? [] }).then((r) => r.data),

  medications: (search?: string) =>
    api.get<Medication[]>('/medications', { params: { search } }).then((r) => r.data),

  listModeles: () => api.get<PrescriptionModele[]>('/prescription-modeles').then((r) => r.data),

  createModele: (data: { nom: string; contenu: string }) =>
    api.post<PrescriptionModele>('/prescription-modeles', data).then((r) => r.data),

  deleteModele: (id: number) =>
    api.delete(`/prescription-modeles/${id}`).then((r) => r.data),
};

// ===== MÉDICAMENTS (page "Médicaments", 2026-10-02) =====
// Catalogue commun (lecture seule) + médicaments propres au cabinet
// (modifiables, `modifiable: true`), avec compteur "Prescrit" filtré par
// cabinet côté API — voir prescriptionsApi.medications pour la recherche
// rapide (autocomplete) utilisée dans le formulaire d'ordonnance.
export const medicationsApi = {
  list: (params?: { search?: string; page?: number; limit?: number }) =>
    api
      .get<{ items: Medication[]; total: number; page: number; pageCount: number }>(
        '/medications/catalog',
        { params },
      )
      .then((r) => r.data),

  create: (data: { nom: string; dosage?: string; forme?: string; posologieDefaut?: string }) =>
    api.post<Medication>('/medications', data).then((r) => r.data),

  update: (
    id: number,
    data: { nom?: string; dosage?: string; forme?: string; posologieDefaut?: string },
  ) => api.patch<Medication>(`/medications/${id}`, data).then((r) => r.data),

  remove: (id: number) => api.delete(`/medications/${id}`).then((r) => r.data),
};

// ===== PATIENT IMAGES (photos, radios, scans) =====
export interface PatientImage {
  id: number;
  patientId: number;
  type: string;
  titre?: string | null;
  cheminFichier: string;
  tailleOctets?: string | null;
  mimeType?: string | null;
  datePrise?: string | null;
  observation?: string | null;
  uploadedById?: number | null;
  createdAt: string;
  url?: string | null;
}

export const patientImagesApi = {
  list: (patientId: number) =>
    api.get<PatientImage[]>(`/patients/${patientId}/images`).then((r) => r.data),

  upload: (
    patientId: number,
    file: File,
    data: { type: string; titre?: string; observation?: string; datePrise?: string },
    onProgress?: (percent: number) => void,
  ) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', data.type);
    if (data.titre) formData.append('titre', data.titre);
    if (data.observation) formData.append('observation', data.observation);
    if (data.datePrise) formData.append('datePrise', data.datePrise);
    return api
      .post<PatientImage>(`/patients/${patientId}/images`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => {
          if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
        },
      })
      .then((r) => r.data);
  },

  delete: (patientId: number, imageId: number) =>
    api.delete(`/patients/${patientId}/images/${imageId}`).then((r) => r.data),
};

// ===== REMINDERS (rappels manuels) =====
export interface Reminder {
  id: number;
  cabinetId: number;
  patientId: number;
  dateRappel: string;
  note?: string | null;
  termine: boolean;
  smsEnvoye: boolean;
  smsEnvoyeAt?: string | null;
  createdById?: number | null;
  createdAt: string;
  patient?: { id: number; nom: string; prenom: string; gsm?: string | null };
}

export const remindersApi = {
  listByPatient: (patientId: number) =>
    api
      .get<Reminder[]>('/reminders', { params: { patientId, includeDone: true } })
      .then((r) => r.data),

  listPending: () => api.get<Reminder[]>('/reminders').then((r) => r.data),

  create: (data: { patientId: number; dateRappel: string; note?: string }) =>
    api.post<Reminder>('/reminders', data).then((r) => r.data),

  update: (id: number, data: { termine?: boolean; dateRappel?: string; note?: string }) =>
    api.patch<Reminder>(`/reminders/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/reminders/${id}`).then((r) => r.data),
};


// ===== BILLING (abonnement, paiement Konnect) =====
export type PlanKey = 'starter' | 'pro' | 'premium';

export interface PlanDefinition {
  label: string;
  prixMillimes: number;
  maxPatients: number | null;
  maxPraticiens: number | null;
}

export interface BillingStatus {
  plan: PlanKey;
  label: string;
  statut: string;
  trialEndsAt?: string | null;
  subscriptionEndsAt?: string | null;
  accesBloque: boolean;
  usage: {
    patients: { utilises: number; max: number | null };
    praticiens: { utilises: number; max: number | null };
  };
  plansDisponibles: Record<PlanKey, PlanDefinition>;
}

export const billingApi = {
  status: () => api.get<BillingStatus>('/billing/status').then((r) => r.data),

  checkout: (plan: PlanKey) =>
    api
      .post<{ payUrl: string; paymentRef: string }>('/billing/checkout', { plan })
      .then((r) => r.data),
};

export interface StatisticsOverview {
  periode: { mois: number; depuis: string };
  patients: { total: number; parMois: { mois: string; nouveaux: number }[] };
  rendezVous: {
    parMois: {
      mois: string;
      total: number;
      planifie: number;
      confirme: number;
      en_cours: number;
      termine: number;
      annule: number;
      absent: number;
    }[];
    tauxAbsence: number;
    tauxConfirmation: number;
  };
  recettes: { total: number; parMois: { mois: string; montant: number }[] };
  actesFrequents: { libelle: string; count: number }[];
}

// STEP 4 — compteurs du tableau de bord automatisation no-show, remplace le
// placeholder "Bientôt disponible" de AutomationOverviewPage.
export interface AutomationOverview {
  noShows: number;
  relances: {
    enAttente: number;
    recupere: number;
    perdu: number;
    annule: number;
  };
}

export const statisticsApi = {
  overview: (months = 6) =>
    api.get<StatisticsOverview>(`/statistics/overview?months=${months}`).then((r) => r.data),
  automationOverview: () =>
    api.get<AutomationOverview>('/statistics/automation-overview').then((r) => r.data),
};

export interface PrescriptionModele {
  id: number;
  cabinetId: number;
  nom: string;
  contenu: string;
  createdById: number;
  createdAt: string;
}


// ===== AUTOMATISATION PATIENTS =====
export interface AutomationSettings {
  id: number;
  cabinetId: number;
  rappelsActifs: boolean;
  noShowActif: boolean;
  recallActif: boolean;
  rappelOffsetsHeures: number[];
  delaiNoShowHeures: number;
  recallDefautMois: number;
}

export const automationApi = {
  getSettings: () => api.get<AutomationSettings>('/automation-settings').then((r) => r.data),
  updateSettings: (data: Partial<Omit<AutomationSettings, 'id' | 'cabinetId'>>) =>
    api.patch<AutomationSettings>('/automation-settings', data).then((r) => r.data),
};

// ===== WHATSAPP TEMPLATES =====
export interface WhatsAppTemplate {
  id: number;
  cabinetId: number;
  type: 'reminder' | 'recall' | 'no_show';
  nom: string;
  contenu: string;
  // Rappels WhatsApp (2026-10-23) : langue du modèle.
  langue: 'fr' | 'ar';
  statutApprobation: 'brouillon' | 'en_attente' | 'approuve' | 'rejete';
  metaTemplateName: string | null;
  createdAt: string;
}

export const whatsappApi = {
  listTemplates: (type?: WhatsAppTemplate['type']) =>
    api.get<WhatsAppTemplate[]>('/whatsapp-templates', { params: { type } }).then((r) => r.data),
  createTemplate: (data: { type: WhatsAppTemplate['type']; nom: string; contenu: string; langue: WhatsAppTemplate['langue'] }) =>
    api.post<WhatsAppTemplate>('/whatsapp-templates', data).then((r) => r.data),
  updateTemplate: (id: number, data: Partial<{ nom: string; contenu: string; type: WhatsAppTemplate['type']; langue: WhatsAppTemplate['langue'] }>) =>
    api.patch<WhatsAppTemplate>(`/whatsapp-templates/${id}`, data).then((r) => r.data),
  deleteTemplate: (id: number) => api.delete(`/whatsapp-templates/${id}`).then((r) => r.data),
};

// ===== APPOINTMENT REMINDERS (automatisation) =====
export interface AppointmentReminder {
  id: number;
  appointmentId: number;
  offsetHours: number;
  statut: 'programme' | 'envoye' | 'delivre' | 'lu' | 'repondu' | 'echec' | 'annule';
  envoyeAt: string | null;
  appointment?: any;
  patient?: any;
}

export const appointmentRemindersApi = {
  list: (statut?: AppointmentReminder['statut']) =>
    api.get<AppointmentReminder[]>('/appointment-reminders', { params: { statut } }).then((r) => r.data),
};

// ===== NO-SHOW RECOVERIES (automatisation) =====
export interface NoShowRecovery {
  id: number;
  appointmentId?: number;
  patientId?: number;
  // STEP 4 — 'annule' : la relance a été invalidée automatiquement car le
  // RDV source a été recorrigé hors du statut no_show avant traitement (voir
  // AutomationEventsListener.handleAppointmentNoShowCorrected côté backend).
  // Ce n'est jamais une transition manuelle.
  statut: 'en_attente' | 'recupere' | 'perdu' | 'annule';
  nouveauAppointmentId?: number | null;
  nouveauAppointment?: any;
  appointment?: any;
  patient?: any;
  dentiste?: any;
  type?: any;
  typeRendezVous?: any;
  dateRendezVous?: string;
}

export const noShowRecoveriesApi = {
  list: (statut?: NoShowRecovery['statut']) =>
    api.get<NoShowRecovery[]>('/no-show-recoveries', { params: { statut } }).then((r) => r.data),
  markAsLost: (id: number) =>
    api.patch<NoShowRecovery>(`/no-show-recoveries/${id}`, { statut: 'perdu' }).then((r) => r.data),
  // STEP 4 — le patient a repris rendez-vous (ou a été recontacté avec
  // succès). Le lien vers le nouveau RDV est optionnel.
  markRecovered: (id: number, nouveauAppointmentId?: number) =>
    api
      .patch<NoShowRecovery>(`/no-show-recoveries/${id}/recovered`, { nouveauAppointmentId })
      .then((r) => r.data),
};

// ===== RECALLS (automatisation) =====
export interface Recall {
  id: number;
  patientId: number;
  typeRecallMois: number | null;
  dateDerniereVisite: string | null;
  dateEcheance: string;
  statut: 'a_venir' | 'du' | 'envoye' | 'converti' | 'annule';
  patient?: any;
}

export const recallsApi = {
  list: (statut?: Recall['statut']) =>
    api.get<Recall[]>('/recalls', { params: { statut } }).then((r) => r.data),
  create: (data: { patientId: number; typeRecallMois?: number; dateEcheance?: string }) =>
    api.post<Recall>('/recalls', data).then((r) => r.data),
  update: (id: number, data: Partial<{ dateEcheance: string; typeRecallMois: number; statut: Recall['statut'] }>) =>
    api.patch<Recall>(`/recalls/${id}`, data).then((r) => r.data),
  remove: (id: number) => api.delete(`/recalls/${id}`).then((r) => r.data),
};

// ===== FINANCE (facturation) =====
export interface FinanceOverview {
  totalEncaisse: number;
  totalImpaye: number;
  nbPatientsImpaye: number;
}

export interface UnpaidPatient {
  patientId: number;
  nom: string;
  prenom: string;
  gsm: string | null;
  numeroDossier: string;
  total: number;
  recu: number;
  remise: number;
  reste: number;
}

export interface FinancePayment {
  id: number;
  montant: number;
  modeReglement: string;
  datePaiement: string;
  patientId: number;
  nomPatient: string;
  prenomPatient: string;
  numeroDossier: string;
}

export const financeApi = {
  getOverview: (months?: number) =>
    api.get<FinanceOverview>('/finance/overview', { params: { months } }).then((r) => r.data),
  listUnpaid: () => api.get<UnpaidPatient[]>('/finance/unpaid').then((r) => r.data),
  listPayments: (params?: { from?: string; to?: string; patientId?: number }) =>
    api.get<FinancePayment[]>('/finance/payments', { params }).then((r) => r.data),
};

// ===== CAISSE & CHÈQUES (2026-09-27) =====
export interface CaissePaiement {
  id: number;
  heure: string;
  montant: number;
  modeReglement: string;
  numeroCheque: string | null;
  banque: string | null;
  dateEcheance: string | null;
  dateEncaissement: string | null;
  acte: string | null;
  patientId: number;
  nomPatient: string;
  prenomPatient: string;
  numeroDossier: string;
  encaissePar: string | null;
}

export interface CaisseJour {
  date: string;
  total: number;
  nombre: number;
  parMode: Record<string, number>;
  paiements: CaissePaiement[];
}

export interface Cheque {
  id: number;
  montant: number;
  numeroCheque: string | null;
  banque: string | null;
  dateEcheance: string | null;
  dateEncaissement: string | null;
  datePaiement: string;
  patientId: number;
  nomPatient: string;
  prenomPatient: string;
  numeroDossier: string;
}

export type ChequeStatut = 'en_attente' | 'encaisse' | 'tous';

export const caisseApi = {
  jour: (date: string) =>
    api.get<CaisseJour>('/finance/caisse', { params: { date } }).then((r) => r.data),
  cheques: (statut: ChequeStatut) =>
    api
      .get<{ total: number; totalEnAttente: number; cheques: Cheque[] }>('/finance/cheques', { params: { statut } })
      .then((r) => r.data),
  setEncaisse: (id: number, encaisse: boolean, dateEncaissement?: string) =>
    api.patch(`/finance/cheques/${id}`, { encaisse, dateEncaissement }).then((r) => r.data),
};

// ===== ESSAI EN UN CLIC (page publique) =====
export interface EssaiCree extends AuthResponse {
  email: string;
  motDePasse: string;
  expireLe: string;
}

export const essaiApi = {
  creer: (data: {
    prenom: string;
    nom: string;
    nomCabinet: string;
    gsm: string;
    siteWeb?: string;
  }) => apiPublic.post<EssaiCree>('/public/essai', data).then((r) => r.data),
};

// ===== ADMIN (comptes démo et clients) =====
export interface DemoAccount {
  cabinetId: number;
  nomCabinet: string;
  email: string | null;
  medecin: string | null;
  telephone: string | null;
  createdAt: string;
  demoExpiresAt: string | null;
  expired: boolean;
}

export interface CreatedDemoAccount {
  cabinetId: number;
  nomCabinet: string;
  email: string;
  password: string;
  type: 'demo' | 'permanent';
  demoExpiresAt: string | null;
  trialEndsAt: string | null;
}

export interface AllAccount {
  cabinetId: number;
  nomCabinet: string;
  // Compte principal du cabinet, cible de « Réinitialiser le mot de passe » (2026-10-29).
  userId: number | null;
  email: string | null;
  type: 'demo' | 'permanent';
  plan: string;
  subscriptionStatus: string;
  createdAt: string;
  demoExpiresAt: string | null;
  trialEndsAt: string | null;
  subscriptionEndsAt: string | null;
  statut: 'actif' | 'expire' | 'essai' | 'essai_termine' | 'abonne';
}

export const adminApi = {
  listDemoAccounts: () => api.get<DemoAccount[]>('/admin/demo-accounts').then((r) => r.data),
  createDemoAccount: (data: { nomCabinet: string; prenom: string; nom: string; email: string; type: 'demo' | 'permanent' }) =>
    api.post<CreatedDemoAccount>('/admin/demo-accounts', data).then((r) => r.data),
  listAllAccounts: () => api.get<AllAccount[]>('/admin/accounts').then((r) => r.data),
  deleteAccount: (cabinetId: number) =>
    api.delete<{ success: boolean; cabinetId: number; nomCabinet: string }>(`/admin/accounts/${cabinetId}`).then((r) => r.data),
  // Mot de passe oublié (2026-10-29) : renvoie un mot de passe temporaire, affiché une seule fois.
  resetPassword: (userId: number) =>
    api
      .post<{ userId: number; email: string; tempPassword: string }>(`/admin/users/${userId}/reset-password`)
      .then((r) => r.data),
};

// ===== EXPENSES (dépenses du cabinet) =====
export interface Expense {
  id: number;
  cabinetId: number;
  categorie: string | null;
  libelle: string;
  montant: number;
  dateDepense: string;
  fournisseur: string | null;
  justificatif: string | null;
  createdById: number | null;
  createdAt: string;
}

export interface ExpensesOverview {
  total: number;
  parCategorie: { categorie: string; total: number }[];
}

export const expensesApi = {
  list: (params?: { from?: string; to?: string; categorie?: string }) =>
    api.get<Expense[]>('/expenses', { params }).then((r) => r.data),

  getOverview: (months?: number) =>
    api.get<ExpensesOverview>('/expenses/overview', { params: { months } }).then((r) => r.data),

  create: (data: {
    libelle: string;
    montant: number;
    dateDepense: string;
    categorie?: string;
    fournisseur?: string;
    justificatif?: string;
  }) => api.post<Expense>('/expenses', data).then((r) => r.data),

  update: (
    id: number,
    data: Partial<{
      libelle: string;
      montant: number;
      dateDepense: string;
      categorie: string;
      fournisseur: string;
      justificatif: string;
    }>,
  ) => api.patch<Expense>(`/expenses/${id}`, data).then((r) => r.data),

  delete: (id: number) => api.delete(`/expenses/${id}`).then((r) => r.data),
};

// ===== DOCUMENTS (chantier Dentalis — page Documents, 2026-09-21) =====
// Couvre les 4 types autres que l'ordonnance (voir prescriptionsApi
// ci-dessus pour les ordonnances, restées dans leur propre table).
export const documentsApi = {
  list: (params?: { type?: DocumentType; search?: string; page?: number; limit?: number }) =>
    api
      .get<{ items: PatientDocument[]; total: number; page: number; pageCount: number }>(
        '/documents',
        { params },
      )
      .then((r) => r.data),

  byPatient: (patientId: number) =>
    api.get<PatientDocument[]>(`/patients/${patientId}/documents`).then((r) => r.data),

  get: (id: number) => api.get<PatientDocument>(`/documents/${id}`).then((r) => r.data),

  create: (data: {
    patientId: number;
    type: DocumentType;
    contenu: string;
    montant?: number;
    dateEmission?: string;
  }) => api.post<PatientDocument>('/documents', data).then((r) => r.data),
};

// ===== CABINET (entête des documents imprimés) =====
export const cabinetApi = {
  me: () => api.get<CabinetMe>('/cabinet/me').then((r) => r.data),
};

// ===== RÉSERVATION EN LIGNE (2026-10-30) =====
export interface PlageHoraire {
  debut: string;
  fin: string;
}

/** Clés '0' (dimanche) à '6' (samedi) ; un jour absent est fermé. */
export type HorairesReservation = Record<string, PlageHoraire[]>;

export interface ReglagesReservation {
  active: boolean;
  slug: string;
  horaires: HorairesReservation;
  dureeCreneau: number;
  adresse: string;
  telephone: string;
}

export interface PatientTrouve {
  id: number;
  nom: string;
  prenom: string;
  numeroDossier: string;
  gsm: string;
  estProspect: boolean;
}

export interface DemandeRdv {
  id: number;
  prenom: string;
  nom: string;
  gsm: string;
  motif: string | null;
  langue: string;
  dateDebut: string;
  dateFin: string;
  createdAt: string;
  patientsTrouves: PatientTrouve[];
}

export type DemandeTraitee = Omit<DemandeRdv, 'patientsTrouves'> & { statut: 'confirmee' | 'refusee' };

export const reservationApi = {
  reglages: () => api.get<ReglagesReservation>('/reservation/reglages').then((r) => r.data),
  modifierReglages: (data: ReglagesReservation) =>
    api.patch<ReglagesReservation>('/reservation/reglages', data).then((r) => r.data),
  demandes: () => api.get<DemandeRdv[]>('/reservation/demandes').then((r) => r.data),
  compte: () => api.get<{ enAttente: number }>('/reservation/demandes/compte').then((r) => r.data),
  aPrevenir: () => api.get<DemandeTraitee[]>('/reservation/demandes/a-prevenir').then((r) => r.data),
  confirmer: (id: number, patientId?: number) =>
    api.post(`/reservation/demandes/${id}/confirmer`, { patientId }).then((r) => r.data),
  refuser: (id: number) => api.post(`/reservation/demandes/${id}/refuser`).then((r) => r.data),
};

export interface CabinetPublic {
  nom: string;
  adresse: string | null;
  telephone: string | null;
  joursOuverts: number[];
  aujourdhui: string;
  dernierJour: string;
}

export interface NouvelleDemandeRdv {
  prenom: string;
  nom: string;
  gsm: string;
  motif?: string;
  date: string;
  heure: string;
  langue: string;
  siteWeb?: string;
}

export const reservationPublicApi = {
  cabinet: (slug: string) =>
    apiPublic.get<CabinetPublic>(`/public/cabinets/${encodeURIComponent(slug)}`).then((r) => r.data),
  creneaux: (slug: string, date: string) =>
    apiPublic
      .get<{ date: string; heures: string[] }>(`/public/cabinets/${encodeURIComponent(slug)}/creneaux`, {
        params: { date },
      })
      .then((r) => r.data),
  envoyer: (slug: string, data: NouvelleDemandeRdv) =>
    apiPublic.post(`/public/cabinets/${encodeURIComponent(slug)}/demandes`, data).then((r) => r.data),
};

// ===== ÉQUIPE (Phase 2, 2026-09-29) =====
export interface TeamMember {
  id: number;
  nom: string;
  prenom: string;
  email: string;
  role: Role;
  actif: boolean;
  createdAt: string;
}

export interface InvitedTeamMember extends TeamMember {
  tempPassword: string;
}

export const teamApi = {
  list: () => api.get<TeamMember[]>('/team').then((r) => r.data),

  invite: (data: { nom: string; prenom: string; email: string; role: Role }) =>
    api.post<InvitedTeamMember>('/team', data).then((r) => r.data),

  update: (id: number, data: Partial<{ role: Role; actif: boolean }>) =>
    api.patch<TeamMember>(`/team/${id}`, data).then((r) => r.data),
};
