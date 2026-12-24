import extraTranslations from './extraTranslations';

import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

const resources = {
  en: {
    translation: {
      language: 'Language',
      patientPortal: 'Patient Portal',
      welcome: 'Welcome',
      signOut: 'Sign out',
      bookAppointment: 'Book an appointment',
      myAppointments: 'My appointments',
      myQueue: 'My queue status',
      viewQueue: 'View queue status',
      refreshQueue: 'Refresh queue status',
      queueNumber: 'Queue number',
      hospital: 'Hospital',
      department: 'Department',
      date: 'Date',
      time: 'Time',
      confirmBooking: 'Confirm booking',
      reschedule: 'Reschedule',
      cancel: 'Cancel',
      waiting: 'Waiting to be called',
      called: 'Please proceed to reception',
      in_service: 'In service',
      completed: 'Appointment completed',
      cancelled: 'Cancelled',
      booked: 'Booked',
      checked_in: 'Checked in',
      email: 'Email address',
      password: 'Password',
      signIn: 'Sign in',
      register: 'Create an account',
      dashboard: 'Dashboard',
      loading: 'Loading...'
    }
  },

  af: {
    translation: {
      language: 'Taal',
      patientPortal: 'Pasiëntportaal',
      welcome: 'Welkom',
      signOut: 'Meld af',
      bookAppointment: 'Maak ’n afspraak',
      myAppointments: 'My afsprake',
      myQueue: 'My toustatus',
      viewQueue: 'Bekyk toustatus',
      refreshQueue: 'Verfris toustatus',
      queueNumber: 'Tounommer',
      hospital: 'Hospitaal',
      department: 'Afdeling',
      date: 'Datum',
      time: 'Tyd',
      confirmBooking: 'Bevestig afspraak',
      reschedule: 'Herskeduleer',
      cancel: 'Kanselleer',
      waiting: 'Wag om geroep te word',
      called: 'Gaan asseblief na ontvangs',
      in_service: 'Word gehelp',
      completed: 'Afspraak voltooi',
      cancelled: 'Gekanselleer',
      booked: 'Bespreek',
      checked_in: 'Aangemeld',
      email: 'E-posadres',
      password: 'Wagwoord',
      signIn: 'Meld aan',
      register: 'Skep ’n rekening',
      dashboard: 'Tuisblad',
      loading: 'Laai...'
    }
  },

  xh: {
    translation: {
      language: 'Ulwimi',
      patientPortal: 'Indawo yezigulana',
      welcome: 'Wamkelekile',
      signOut: 'Phuma',
      bookAppointment: 'Bhukisha idinga',
      myAppointments: 'Amadinga am',
      myQueue: 'Imeko yam emgceni',
      viewQueue: 'Jonga imeko yomgca',
      refreshQueue: 'Hlaziya imeko yomgca',
      queueNumber: 'Inombolo yomgca',
      hospital: 'Isibhedlele',
      department: 'Isebe',
      date: 'Umhla',
      time: 'Ixesha',
      confirmBooking: 'Qinisekisa idinga',
      reschedule: 'Tshintsha ixesha ledinga',
      cancel: 'Rhoxisa',
      waiting: 'Ulinde ukubizwa',
      called: 'Nceda uye kwindawo yolwamkelo',
      in_service: 'Uyancedwa',
      completed: 'Idinga ligqityiwe',
      cancelled: 'Lirhoxisiwe',
      booked: 'Libhukishiwe',
      checked_in: 'Ufike waqinisekiswa',
      email: 'Idilesi ye-imeyile',
      password: 'Igama lokugqitha',
      signIn: 'Ngena',
      register: 'Yenza iakhawunti',
      dashboard: 'Iphepha eliphambili',
      loading: 'Iyalayisha...'
    }
  }
};

Object.keys(extraTranslations).forEach(lang => {
  Object.assign(resources[lang].translation, extraTranslations[lang]);
});

i18n.use(initReactI18next).init({
  resources,
  lng: localStorage.getItem('mediqueue-language') || 'en',
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false
  }
});

function updateLanguage(language) {
  localStorage.setItem('mediqueue-language', language);
  document.documentElement.lang = language;
}

i18n.on('languageChanged', updateLanguage);
updateLanguage(i18n.language || 'en');

export default i18n;

