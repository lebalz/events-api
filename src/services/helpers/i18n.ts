interface i18nMessage {
    de: string;
    fr: string;
}

const i18n = {
    audience: {
        de: 'Zielgruppe',
        fr: 'Participant·e·s'
    },
    classes: {
        de: 'Klassen',
        fr: 'Classes'
    },
    description: {
        de: 'Titel',
        fr: 'Titre'
    },
    deleted: {
        de: 'Gelöscht',
        fr: 'Supprimé'
    },
    deletedEvent: {
        de: 'Gelöschter Termin',
        fr: 'Evénement supprimé'
    },
    deletedAt: {
        de: 'Gelöscht am',
        fr: 'Supprimé le'
    },
    classGroups: {
        de: 'Klassenstufen',
        fr: 'Niveaux'
    },
    teachingAffected: {
        de: 'Unterricht betroffen?',
        fr: 'Leçons impactés?'
    },
    affectsDepartment2: {
        de: 'Bilingue Lehrpersonen betroffen?',
        fr: 'Profs bilingues concerné·e·s?'
    },
    start: {
        de: 'Start',
        fr: 'Début'
    },
    end: {
        de: 'Ende',
        fr: 'Fin'
    },
    location: {
        de: 'Ort',
        fr: 'Lieu'
    },
    descriptionLong: {
        de: 'Beschreibung',
        fr: 'Description'
    },
    state: {
        de: 'Status',
        fr: 'Statut'
    },
    cloned: {
        de: 'Kopiert',
        fr: 'Copié'
    },
    updatedAt: {
        de: 'Zuletzt geändert',
        fr: 'Dernière modification'
    },
    updatedEvent: {
        de: 'Termin aktualisiert',
        fr: 'Evénement actualisé'
    },
    updatedEvent_AffectedNow: {
        de: 'Aktualisierter Termin betrifft dich',
        fr: 'Evénement actualisé vous concerne'
    },
    updatedEvent_AffectedPrevious: {
        de: 'Aktualisierter Termin betrifft dich nicht mehr',
        fr: 'Evénement actualisé ne vous concerne plus'
    },
    changedFields: {
        de: 'Geänderte Felder',
        fr: 'Champs modifiés'
    },
    reviewRequested: {
        de: 'Überprüfung angefordert',
        fr: 'Examen demandé'
    },
    reviewRequestedMessage: {
        de: 'hat einen Termin zur Überprüfung eingereicht',
        fr: 'a soumis un événement pour examen'
    },
    reviewsRequestedMessage: {
        de: 'hat {n} Termine zur Überprüfung eingereicht',
        fr: 'a soumis {n} événements pour examen'
    },
    deletedEventMessage: {
        de: 'hat einen Termin gelöscht',
        fr: 'a supprimé un événement'
    },
    eventAccepted: {
        de: 'Termineintrag angenommen',
        fr: 'Evénement accepté'
    },
    eventChangeAccepted: {
        de: 'Terminänderung angenommen',
        fr: "Changement d'événement accepté"
    },
    eventAcceptedMessage: {
        de: 'Der eingereichte Termin wurde angenommen und ist nun veröffentlicht',
        fr: "L'événement soumis a été accepté et est maintenant publié"
    },
    publishedEvent: {
        de: 'Veröffentlichter Termin',
        fr: 'Evénement publié'
    },
    eventRefused: {
        de: 'Termineintrag abgelehnt',
        fr: 'Evénement refusé'
    },
    reasonForRejection: {
        de: 'Grund für Ablehnung',
        fr: 'Motif du refus'
    },
    reviewer: {
        de: 'Reviewer:in',
        fr: 'Examinateur'
    },
    event: {
        de: 'Termin',
        fr: 'Evénement'
    },
    viewOnline: {
        de: 'Online ansehen',
        fr: 'Voir en ligne'
    },
    field: {
        de: 'Feld',
        fr: 'Champ'
    },
    previous: {
        de: 'Vorher',
        fr: 'Précédent'
    },
    new: {
        de: 'Neu',
        fr: 'Nouveau'
    },
    newEvent: {
        de: 'Neuer Termin',
        fr: 'Nouvel événement'
    },
    value: {
        de: 'Wert',
        fr: 'Valeur'
    },
    seeEvent: {
        de: 'Termin Ansehen',
        fr: "Voir l'événement"
    },
    seeEvents: {
        de: 'Termine Ansehen',
        fr: 'Voir les événements'
    },
    seeNewEvent: {
        de: 'Neuer Termin Ansehen',
        fr: 'Voir le nouvel événement'
    },
    seeUpdatedEvent: {
        de: 'Aktualisierter Termin Ansehen',
        fr: "Voir l'événement actualisé"
    },
    seeDeletedEvent: {
        de: 'Gelöschter Termin Ansehen',
        fr: "Voir l'événement supprimé"
    },
    eventAppName: {
        de: 'Terminplan',
        fr: 'Calendrier'
    },
    YES: {
        de: 'Ja',
        fr: 'Oui'
    },
    NO: {
        de: 'Nein',
        fr: 'Non'
    },
    PARTIAL: {
        de: 'Teilweise',
        fr: 'Partiellement'
    },
    STUDENTS: {
        de: 'Schüler:innen',
        fr: 'Élèves'
    },
    KLP: {
        de: 'Klassenlehrpersonen',
        fr: 'Enseignant·e principal·e'
    },
    LP: {
        de: 'Lehrpersonen',
        fr: 'Enseignant·e·s'
    },
    ALL: {
        de: 'Alle',
        fr: 'Tous'
    },
    DRAFT: {
        de: 'Entwurf',
        fr: 'Brouillon'
    },
    PUBLISHED: {
        de: 'Veröffentlicht',
        fr: 'Publié'
    },
    REVIEW: {
        de: 'Zur Überprüfung',
        fr: 'À examiner'
    },
    REFUSED: {
        de: 'Abgelehnt',
        fr: 'Refusé'
    },
    Mo: {
        de: 'Mo',
        fr: 'Lu'
    },
    Di: {
        de: 'Di',
        fr: 'Ma'
    },
    Mi: {
        de: 'Mi',
        fr: 'Me'
    },
    Do: {
        de: 'Do',
        fr: 'Je'
    },
    Fr: {
        de: 'Fr',
        fr: 'Ve'
    },
    Sa: {
        de: 'Sa',
        fr: 'Sa'
    },
    So: {
        de: 'So',
        fr: 'Di'
    },
    kw: {
        de: 'KW',
        fr: 'SC'
    },
    weekday: {
        de: 'Wochentag',
        fr: 'Jour de la semaine'
    },
    dateStart: {
        de: 'Datum Beginn',
        fr: 'Date début'
    },
    timeStart: {
        de: 'Zeit Beginn',
        fr: 'Heure début'
    },
    dateEnd: {
        de: 'Datum Ende',
        fr: 'Date fin'
    },
    timeEnd: {
        de: 'Zeit Ende',
        fr: 'Heure fin'
    },
    // column header of the V1 import, see `importV1.ts`
    bilingueLPsAffected: {
        de: "Bilingue LP's betroffen",
        fr: 'Concerne profs des classes bilingues?'
    },
    affects: {
        de: 'Betrifft',
        fr: 'Concerne'
    },
    events: {
        de: 'Termine',
        fr: 'Evénements'
    },
    excludedClasses: {
        de: 'Ausgeschlossene Klassen',
        fr: 'Classes exclues'
    },
    unsubscribe: {
        de: 'Abbestellen',
        fr: 'Se désabonner'
    }
} satisfies { [key: string]: i18nMessage };

export type i18nKey = keyof typeof i18n;

export const translate = (key: i18nKey, language: 'de' | 'fr'): string => {
    if (key in i18n) {
        return i18n[key as keyof typeof i18n][language];
    }
    return key;
};
