import { Link } from 'react-router-dom';
import { Card } from '../../components/Card.jsx';
import { LegalTable } from '../../components/LegalTable.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { PRIVACY_CONTACT_EMAIL as CONTACT_EMAIL } from '../../config/privacy.js';

const SECTIONS = [
  { id: 'editeur', label: 'Éditeur' },
  { id: 'objet', label: 'Objet' },
  { id: 'compte', label: 'Compte et accès' },
  { id: 'hors-ligne', label: 'Hors ligne et synchronisation' },
  { id: 'engagements', label: 'Engagements' },
  { id: 'propriete', label: 'Propriété intellectuelle' },
  { id: 'disponibilite', label: 'Disponibilité' },
  { id: 'responsabilite', label: 'Responsabilité' },
  { id: 'donnees', label: 'Données personnelles' },
  { id: 'duree', label: 'Durée et fermeture' },
  { id: 'modifications', label: 'Modifications' },
  { id: 'droit', label: 'Droit et contact' },
];

/** Marqueur visible des informations que seul l'éditeur peut fournir avant publication. */
function ToComplete({ children }) {
  return (
    <span className="rounded-field border border-warning/50 bg-warning/10 px-1.5 py-0.5 font-medium text-warning-content">
      [À compléter : {children}]
    </span>
  );
}

export function TermsPage() {
  return (
    <>
      <PageHeader
        title="Conditions générales d’utilisation"
        subtitle="Règles d’utilisation de « Carnet de notes », outil de gestion pédagogique hors ligne pour enseignants."
      />

      <div className="space-y-6">
        <Card
          title="Avant publication publique"
          description="Ce document est un projet à finaliser par l’éditeur du service."
        >
          <p className="text-sm text-base-content/80">
            Les passages marqués <ToComplete>informations à renseigner</ToComplete> ci-dessous dépendent de votre
            situation juridique, de votre hébergement et de vos choix de service : ils ne peuvent pas être déduits du code.
            Remplissez-les et faites relire le texte par un professionnel du droit avant une diffusion large. Ce document
            ne constitue pas un avis juridique.
          </p>
          <nav aria-label="Sections des conditions générales" className="mt-4 flex flex-wrap gap-2">
            {SECTIONS.map(({ id, label }) => (
              <a key={id} href={`#${id}`} className="link link-primary text-sm">{label}</a>
            ))}
          </nav>
        </Card>

        <Card
          id="editeur"
          title="1. Éditeur et définitions"
          description="Identification du service et des parties."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              <span className="font-medium text-base-content">Éditeur du Service :</span>{' '}
              <ToComplete>nom complet ou raison sociale, forme juridique, adresse postale, téléphone, numéro d’immatriculation</ToComplete>.
              Représentant légal (le cas échéant) : <ToComplete>nom et qualité</ToComplete>.
            </p>
            <p>
              <span className="font-medium text-base-content">Le Service :</span> l’application web installable
              « Carnet de notes » accessible à <ToComplete>adresse publique définitive du site, par exemple https://mesnotes.pages.dev</ToComplete>,
              ainsi que son API de synchronisation et ses documents associés.
            </p>
            <p>
              <span className="font-medium text-base-content">L’Utilisateur :</span> toute personne qui utilise le Service,
              avec ou sans compte, pour gérer ses classes et ses notes.
            </p>
            <p>
              <span className="font-medium text-base-content">Données pédagogiques :</span> années scolaires, périodes,
              classes, matières, cours, élèves, évaluations, notes, modèles de documents et fichiers générés.
            </p>
            <p>
              <span className="font-medium text-base-content">Version et entrée en vigueur :</span> version 1.0 (projet),
              applicable à compter du <ToComplete>date d’entrée en vigueur</ToComplete>.
            </p>
          </div>
        </Card>

        <Card
          id="objet"
          title="2. Objet du Service"
          description="Un outil d’aide à la saisie, au calcul et à l’édition, pas une validation administrative."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              Le Service permet à un enseignant de saisir ses classes, ses élèves et ses notes, de calculer moyennes,
              rangs (méthode « 1, 2, 2, 4 »), appréciations et statistiques, et de générer des fiches PDF A4 portrait
              et des classeurs Excel. Il fonctionne d’abord hors connexion ; la création d’un compte et la synchronisation
              entre appareils sont facultatives.
            </p>
            <p>
              L’inscription et l’utilisation sont gratuites à ce jour.{' '}
              <ToComplete>confirmer la gratuité et préciser d’éventuelles limites d’usage ou options payantes</ToComplete>.
            </p>
            <p>
              Le Service est un <span className="font-medium text-base-content">outil d’aide pédagogique</span> : il ne
              remplace ni la validation de l’établissement, ni un système officiel de gestion scolaire, ni un diplôme ou
              un relevé certifié. L’établissement reste seul compétent pour valider, signer et diffuser les résultats.
            </p>
          </div>
        </Card>

        <Card
          id="compte"
          title="3. Accès au Service et compte"
          description="Profil local sans compte, ou compte personnel pour la synchronisation."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              Sans compte, l’Utilisateur peut utiliser toutes les fonctions locales sur son appareil. Pour synchroniser
              ses données, il crée un compte avec une adresse e-mail et un mot de passe d’au moins 8 caractères ;
              le mot de passe est haché côté serveur et n’est jamais conservé en clair. Une session est maintenue par
              un cookie HttpOnly et un jeton d’accès de courte durée.
            </p>
            <p>
              L’Utilisateur est responsable de la confidentialité de son mot de passe et de son appareil. Il doit
              signaler sans délai toute perte, vol ou utilisation non autorisée de son compte à{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="link link-primary">{CONTACT_EMAIL}</a>.
            </p>
            <p>
              <ToComplete>préciser les catégories de personnes autorisées (ex. enseignants, personnels pédagogiques), l’âge minimal requis et si le partage d’un compte entre collègues est interdit ou encadré</ToComplete>.
            </p>
          </div>
        </Card>

        <Card
          id="hors-ligne"
          title="4. Fonctionnement hors ligne et synchronisation"
          description="Aucune note n’est écrasée automatiquement."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              L’interface, les polices et les moteurs de calcul et d’export sont installés sur l’appareil : la saisie,
              les calculs, les statistiques, la sauvegarde fichier et les exports fonctionnent en mode avion. Seuls
              l’inscription, la connexion, la réinitialisation du mot de passe et la synchronisation nécessitent un réseau.
            </p>
            <p>
              Chaque saisie est d’abord enregistrée dans la base locale de l’appareil. Si un compte est connecté, les
              changements sont envoyés par lots puis rapatriés. Les conflits entre deux versions ne sont jamais résolus
              automatiquement : l’Utilisateur choisit explicitement quelle version conserver, ou décide plus tard.
              Une période clôturée verrouille les modifications de notes et d’évaluations jusqu’à réouverture explicite.
            </p>
            <p>
              <span className="font-medium text-base-content">Attention :</span> effacer les données du site dans le
              navigateur, réinitialiser les données locales depuis Paramètres ou désinstaller l’application sans
              synchronisation ni sauvegarde fichier supprime définitivement les saisies non synchronisées de cet appareil.
              L’Utilisateur est invité à télécharger régulièrement une sauvegarde JSON depuis Paramètres.
            </p>
          </div>
        </Card>

        <Card
          id="engagements"
          title="5. Engagements de l’Utilisateur"
          description="Une utilisation conforme, notamment au regard des élèves mineurs."
        >
          <LegalTable
            headers={['Domaine', 'Engagement']}
            rows={[
              [
                'Exactitude',
                'Vérifier les notes saisies, les calculs et les documents avant impression, signature ou diffusion ; le Service ne certifie pas l’exactitude des résultats.',
              ],
              [
                'Données d’élèves',
                'Ne saisir que les champs nécessaires : nom, prénoms et sexe ; le matricule et la date de naissance restent facultatifs. Ne pas collecter de données sensibles superflues sur des mineurs.',
              ],
              [
                'Cadre légal et scolaire',
                'Respecter la loi togolaise n° 2019-014 relative à la protection des données personnelles, le règlement intérieur de l’établissement et obtenir les autorisations requises avant toute diffusion de fiches nominatives.',
              ],
              [
                'Compte et sécurité',
                'Ne pas partager ses identifiants, ne pas tenter d’accéder aux données d’un autre enseignant, signaler toute faille ou anomalie de sécurité.',
              ],
              [
                'Usage du Service',
                'Ne pas détourner, automatiser abusivement ou surcharger le Service, ni contourner le verrouillage d’une période clôturée ou les mécanismes d’isolation entre comptes.',
              ],
              [
                'Sauvegarde',
                'Conserver une copie fichier avant toute réinitialisation, changement d’appareil ou opération sensible.',
              ],
            ]}
          />
        </Card>

        <Card
          id="propriete"
          title="6. Propriété intellectuelle"
          description="Le Service d’un côté, vos données de l’autre."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              Le Service — son code, son interface, son moteur de calcul, ses modèles, son nom et ses visuels — est
              protégé au titre de la propriété intellectuelle et appartient à{' '}
              <ToComplete>titulaire des droits, mention de copyright et régime du code source (propriétaire ou licence ouverte précisée)</ToComplete>.
              Les polices embarquées (Quicksand, Noto Sans) sont utilisées selon leurs licences respectives ;{' '}
              <ToComplete>ajouter les mentions obligatoires de licence des polices et des éventuelles dépendances tierces</ToComplete>.
            </p>
            <p>
              L’Utilisateur conserve la propriété exclusive de ses Données pédagogiques et des documents qu’il génère.
              Il autorise uniquement leur traitement technique et leur hébergement par les prestataires du Service
              lorsque la synchronisation est activée, sans cession de droits ni exploitation commerciale.
            </p>
            <p>
              Toute reproduction ou usage du nom ou des éléments graphiques du Service hors du cadre de l’utilisation
              normale nécessite une autorisation écrite préalable{' '}
              <ToComplete>préciser les éventuelles exceptions (ex. mention dans un rapport d’établissement)</ToComplete>.
            </p>
          </div>
        </Card>

        <Card
          id="disponibilite"
          title="7. Disponibilité, maintenance et garanties"
          description="Le service est fourni « en l’état »."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              Le Service est fourni « en l’état », sans garantie de disponibilité ni d’interruption nulle. L’API peut
              notamment avoir besoin de quelques secondes pour se réactiver après une période d’inactivité ; les
              tentatives d’envoi sont alors réessayées automatiquement et les données locales restent intactes.
              Des maintenances ou incidents chez les hébergeurs peuvent rendre la synchronisation temporairement indisponible.
            </p>
            <p>
              Le mode hors ligne et la sauvegarde fichier permettent de continuer à travailler sans réseau.{' '}
              <ToComplete>préciser un éventuel engagement de disponibilité (SLA), les créneaux de maintenance et le délai de préavis</ToComplete>.
            </p>
            <p>
              L’Éditeur ne garantit pas que les documents produits soient acceptés par une administration ou un
              établissement sans vérification et validation par l’Utilisateur.
            </p>
          </div>
        </Card>

        <Card
          id="responsabilite"
          title="8. Responsabilité"
          description="Répartition des responsabilités et limites."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              L’Utilisateur reste responsable de l’exactitude de ses saisies, de la validation pédagogique des
              résultats, de la conservation de ses sauvegardes et de la diffusion conforme des documents nominatifs.
            </p>
            <p>
              L’Éditeur ne peut être tenu responsable des pertes de données dues à un effacement local, à la perte ou
              au vol d’un appareil, à la divulgation d’un mot de passe, à une coupure réseau ou à une mauvaise
              utilisation du Service, ni des dommages indirects ou consécutifs.
            </p>
            <p>
              La responsabilité de l’Éditeur est limitée aux dommages directs résultant d’un manquement prouvé dans
              la fourniture du Service,{' '}
              <ToComplete>préciser le plafond de responsabilité et les exclusions à faire valider juridiquement, compte tenu de la gratuité du Service</ToComplete>.
              Ne sont pas considérés comme fautifs les événements de force majeure ou les défaillances des
              prestataires d’hébergement et de réseau.
            </p>
          </div>
        </Card>

        <Card
          id="donnees"
          title="9. Données personnelles et suppression"
          description="Voir la politique de confidentialité pour l’inventaire complet."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              Le traitement des données personnelles est décrit dans la{' '}
              <Link to="/politique-de-confidentialite" className="link link-primary">
                politique de confidentialité
              </Link>{' '}
              : données collectées, finalités, cookies et stockage local, durées de conservation et contact.
            </p>
            <p>
              L’Utilisateur peut effacer immédiatement les données présentes sur son appareil depuis Paramètres.
              La suppression définitive du compte et des données synchronisées côté serveur est aujourd’hui traitée
              manuellement sur demande à <a href={`mailto:${CONTACT_EMAIL}`} className="link link-primary">{CONTACT_EMAIL}</a> ;
              <ToComplete>préciser le délai de traitement d’une demande de suppression et les justificatifs éventuellement requis</ToComplete>.
            </p>
          </div>
        </Card>

        <Card
          id="duree"
          title="10. Durée, suspension et fermeture du Service"
          description="Pas d’engagement de durée minimale pour l’Utilisateur."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              L’Utilisateur peut cesser d’utiliser le Service à tout moment, sans formalité, en effaçant ses données
              locales et, le cas échéant, en demandant la suppression de son compte.
              <ToComplete>préciser si une politique d’inactivité entraîne la suppression des comptes et après quelle durée</ToComplete>.
            </p>
            <p>
              <ToComplete>préciser les cas de suspension d’un compte pour manquement aux présentes conditions, la procédure, le préavis et le droit de contestation</ToComplete>.
            </p>
            <p>
              <ToComplete>préciser le préavis en cas d’arrêt définitif du Service et les modalités de récupération des données par les utilisateurs</ToComplete>.
            </p>
          </div>
        </Card>

        <Card
          id="modifications"
          title="11. Modification des présentes conditions"
          description="Une version datée est toujours consultable ici."
        >
          <p className="text-sm text-base-content/80">
            L’Éditeur peut mettre à jour ces conditions pour tenir compte d’évolutions légales ou du Service. La version
            en vigueur est celle publiée sur cette page, avec sa date d’entrée en vigueur.{' '}
            <ToComplete>préciser le mode d’information des utilisateurs (e-mail, bandeau dans l’application) et le délai entre l’annonce et l’entrée en vigueur</ToComplete>.
          </p>
        </Card>

        <Card
          id="droit"
          title="12. Droit applicable et contact"
          description="Pour toute question, demande de suppression ou contestation."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              <ToComplete>préciser le droit applicable (ex. droit togolais) et la juridiction compétente (ex. tribunaux de Lomé), après tentative de résolution amiable</ToComplete>.
            </p>
            <p>
              Contact : <a href={`mailto:${CONTACT_EMAIL}`} className="link link-primary">{CONTACT_EMAIL}</a>.{' '}
              <ToComplete>adresse postale, téléphone, nom du contact et délai de réponse aux demandes</ToComplete>.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
