import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { Card } from '../../components/Card.jsx';
import { LegalTable } from '../../components/LegalTable.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import {
  PRIVACY_CONTACT_EMAIL as CONTACT_EMAIL,
  SITE_PUBLIC_URL,
  SITE_PUBLISHER_NAME,
  SITE_PUBLISHER_ROLE,
  TERMS_CHANGE_NOTICE_DAYS,
  TERMS_DELETION_DAYS,
  TERMS_EFFECTIVE_DATE,
  TERMS_NOTICE_DAYS,
  TERMS_RESPONSE_DAYS,
  TERMS_VERSION,
} from '../../config/legal.js';

const INLINE_LINK = 'link link-primary inline-block break-all py-2.5';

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

export function TermsPage() {
  return (
    <>
      <PageHeader
        large
        title="Conditions générales d’utilisation"
        subtitle="Règles d’utilisation de « Carnet de notes », outil de gestion pédagogique hors ligne pour enseignants."
        actions={
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent('Question sur les conditions générales — Carnet de notes')}`}
            className="btn btn-primary min-h-11 rounded-field"
          >
            <Mail className="size-4" aria-hidden="true" />
            Contacter l’éditeur par e-mail
          </a>
        }
      />

      <div className="space-y-6">
        <Card
          large
          title={`Version ${TERMS_VERSION} — en vigueur depuis le ${TERMS_EFFECTIVE_DATE}`}
          description="Conditions provisoires publiées par l’éditeur du Service."
        >
          <p className="text-base leading-relaxed text-base-content/85">
            Ces conditions ont été rédigées pour « Carnet de notes », édité par {SITE_PUBLISHER_NAME}. Elles peuvent
            être amenées à évoluer : la version en vigueur, datée, est toujours celle publiée sur cette page. Pour toute
            question ou demande, écrivez à{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className={INLINE_LINK}>{CONTACT_EMAIL}</a>. Ce document ne
            constitue pas un avis juridique.
          </p>
          <nav aria-label="Sections des conditions générales" className="mt-4 flex flex-wrap gap-2">
            {SECTIONS.map(({ id, label }) => (
              <a key={id} href={`#${id}`} className="link link-primary inline-flex min-h-11 items-center px-2 text-base">{label}</a>
            ))}
          </nav>
        </Card>

        <Card
          large
          id="editeur"
          title="1. Éditeur et définitions"
          description="Identification du service et des parties."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
            <p>
              <span className="font-semibold text-base-content">Éditeur du Service :</span> M. {SITE_PUBLISHER_NAME},{' '}
              {SITE_PUBLISHER_ROLE.toLowerCase()}, agissant à titre personnel. Les communications écrites relatives au
              Service (questions, demandes d’accès, de rectification ou de suppression) s’adressent à{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={INLINE_LINK}>{CONTACT_EMAIL}</a>.
            </p>
            <p>
              <span className="font-semibold text-base-content">Le Service :</span> l’application web installable
              « Carnet de notes » accessible à{' '}
              <a href={SITE_PUBLIC_URL} className={INLINE_LINK}>{SITE_PUBLIC_URL}</a>{' '}
              (ou toute adresse publique qui lui serait substituée), ainsi que son serveur de synchronisation et ses
              documents associés.
            </p>
            <p>
              <span className="font-semibold text-base-content">L’Utilisateur :</span> toute personne qui utilise le Service,
              avec ou sans compte, pour gérer ses classes et ses notes.
            </p>
            <p>
              <span className="font-semibold text-base-content">Données pédagogiques :</span> années scolaires, périodes,
              classes, matières, cours, élèves, évaluations, notes, modèles de documents et fichiers générés.
            </p>
            <p>
              <span className="font-semibold text-base-content">Version et entrée en vigueur :</span> version{' '}
              {TERMS_VERSION}, applicable à compter du {TERMS_EFFECTIVE_DATE}.
            </p>
          </div>
        </Card>

        <Card
          large
          id="objet"
          title="2. Objet du Service"
          description="Un outil d’aide à la saisie, au calcul et à l’édition, pas une validation administrative."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
            <p>
              Le Service permet à un enseignant de saisir ses classes, ses élèves et ses notes, de calculer moyennes,
              rangs (méthode « 1, 2, 2, 4 »), appréciations et statistiques, et de générer des fiches PDF A4 portrait
              et des classeurs Excel. Il fonctionne d’abord hors connexion ; la création d’un compte et la synchronisation
              entre appareils sont facultatives.
            </p>
            <p>
              L’inscription et l’utilisation du Service sont <span className="font-semibold text-base-content">gratuites</span>,
              sans limite d’usage dans le cadre d’une utilisation pédagogique normale. Aucune option payante ni formule
              premium n’est proposée à ce jour.
            </p>
            <p>
              Le Service est un <span className="font-semibold text-base-content">outil d’aide pédagogique</span> : il ne
              remplace ni la validation de l’établissement, ni un système officiel de gestion scolaire, ni un diplôme ou
              un relevé certifié. L’établissement reste seul compétent pour valider, signer et diffuser les résultats.
            </p>
          </div>
        </Card>

        <Card
          large
          id="compte"
          title="3. Accès au Service et compte"
          description="Profil local sans compte, ou compte personnel pour la synchronisation."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
            <p>
              Sans compte, l’Utilisateur peut utiliser toutes les fonctions locales sur son appareil. Pour synchroniser
              ses données, il crée un compte avec une adresse e-mail et un mot de passe d’au moins 8 caractères ;
              ce mot de passe est protégé sur le serveur et n’est jamais conservé en clair. Un cookie de connexion
              et une session de courte durée permettent de rester connecté sans ressaisir son mot de passe à chaque page.
            </p>
            <p>
              Le Service s’adresse aux enseignants et personnels pédagogiques. La création d’un compte suppose d’être
              majeur, ou d’avoir l’autorisation de son représentant légal. Chaque compte est personnel et destiné à un
              usage individuel : le partage d’identifiants entre collègues est déconseillé, afin de préserver
              la séparation des données de chaque enseignant et la clarté des écarts à vérifier lors d’une synchronisation.
            </p>
            <p>
              L’Utilisateur est responsable de la confidentialité de son mot de passe et de son appareil. Il doit
              signaler sans délai toute perte, vol ou utilisation non autorisée de son compte à{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={INLINE_LINK}>{CONTACT_EMAIL}</a>.
            </p>
          </div>
        </Card>

        <Card
          large
          id="hors-ligne"
          title="4. Fonctionnement hors ligne et synchronisation"
          description="Aucune note n’est écrasée automatiquement."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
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
              <span className="font-semibold text-base-content">Attention :</span> effacer les données du site dans le
              navigateur, réinitialiser les données locales depuis Paramètres ou désinstaller l’application sans
              synchronisation ni fichier de sauvegarde supprime définitivement les saisies non synchronisées de cet appareil.
              L’Utilisateur est invité à télécharger régulièrement une sauvegarde depuis Paramètres.
            </p>
          </div>
        </Card>

        <Card
          large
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
                'Ne pas détourner, automatiser abusivement ou surcharger le Service, ni contourner le verrouillage d’une période clôturée ou la séparation des données entre comptes.',
              ],
              [
                'Sauvegarde',
                'Conserver une copie fichier avant toute réinitialisation, changement d’appareil ou opération sensible.',
              ],
            ]}
          />
        </Card>

        <Card
          large
          id="propriete"
          title="6. Propriété intellectuelle"
          description="Le Service d’un côté, vos données de l’autre."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
            <p>
              Le Service — son code, son interface, son moteur de calcul, ses modèles, son nom et ses visuels — est
              protégé au titre de la propriété intellectuelle et appartient à {SITE_PUBLISHER_NAME} (© {new Date().getFullYear()}{' '}
              {SITE_PUBLISHER_NAME}). Le code source n’est pas distribué sous licence ouverte à ce jour : toute
              reproduction, adaptation ou diffusion du Service hors du cadre de l’utilisation normale nécessite une
              autorisation écrite préalable.
            </p>
            <p>
              Les polices utilisées dans l’application et les documents générés (Quicksand et Noto Sans) sont des
              polices libres, utilisées dans le respect de leur licence (SIL Open Font License 1.1) et de leurs mentions
              d’auteur. Les composants tiers qui font fonctionner l’application conservent leurs licences propres.
            </p>
            <p>
              L’Utilisateur conserve la propriété exclusive de ses Données pédagogiques et des documents qu’il génère.
              Il autorise uniquement leur traitement technique et leur hébergement par les prestataires du Service
              lorsque la synchronisation est activée, sans cession de droits ni exploitation commerciale.
            </p>
            <p>
              La mention du nom « Carnet de notes » dans un rapport d’établissement ou une communication pédagogique
              décrivant l’outil utilisé est autorisée sans demande préalable, à condition de ne pas altérer le nom ni
              d’en revendiquer la paternité.
            </p>
          </div>
        </Card>

        <Card
          large
          id="disponibilite"
          title="7. Disponibilité, maintenance et garanties"
          description="Le service est fourni « en l’état »."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
            <p>
              Le Service est fourni « en l’état », sans engagement de disponibilité continue. Le serveur de
              synchronisation peut notamment avoir besoin de quelques secondes pour se réactiver après une période
              d’inactivité ; les tentatives d’envoi sont alors réessayées automatiquement et les données locales restent
              intactes. Des maintenances ou incidents chez les hébergeurs peuvent rendre la synchronisation
              temporairement indisponible, sans créneau ni préavis garantis.
            </p>
            <p>
              Le mode hors ligne et la sauvegarde fichier permettent de continuer à travailler sans réseau. L’Éditeur
              s’efforce de rétablir le service en cas d’incident signalé à{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={INLINE_LINK}>{CONTACT_EMAIL}</a>.
            </p>
            <p>
              L’Éditeur ne garantit pas que les documents produits soient acceptés par une administration ou un
              établissement sans vérification et validation par l’Utilisateur.
            </p>
          </div>
        </Card>

        <Card
          large
          id="responsabilite"
          title="8. Responsabilité"
          description="Répartition des responsabilités et limites."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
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
              La responsabilité de l’Éditeur, si elle est engagée, est limitée aux dommages directs effectivement
              prouvés résultant d’un manquement dans la fourniture du Service ; compte tenu de la gratuité du Service,
              aucun dommage indirect, perte de profits ou préjudice d’image n’est réparable. Ne sont pas considérés
              comme fautifs les événements de force majeure ou les défaillances des prestataires d’hébergement et de
              réseau.
            </p>
          </div>
        </Card>

        <Card
          large
          id="donnees"
          title="9. Données personnelles et suppression"
          description="Voir la politique de confidentialité pour le détail complet."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
            <p>
              Le traitement des données personnelles est décrit dans la{' '}
              <Link to="/politique-de-confidentialite" className="link link-primary inline-block py-2.5">
                politique de confidentialité
              </Link>{' '}
              : informations enregistrées, finalités, cookies et données locales, durées de conservation et contact.
            </p>
            <p>
              L’Utilisateur peut effacer immédiatement les données présentes sur son appareil depuis Paramètres.
              La suppression définitive du compte et des données synchronisées côté serveur est aujourd’hui traitée
              manuellement sur demande à{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={INLINE_LINK}>{CONTACT_EMAIL}</a> :
              indiquez l’adresse e-mail du compte concerné (ou le nom de l’établissement si vous n’avez pas créé de
              compte, et votre qualité). Un accusé de réception est envoyé, puis la suppression est confirmée par e-mail
              dans un délai raisonnable, en principe sous {TERMS_DELETION_DAYS} jours. Les demandes concernant un élève
              mineur peuvent être formulées par son enseignant ou son représentant légal.
            </p>
          </div>
        </Card>

        <Card
          large
          id="duree"
          title="10. Durée, suspension et fermeture du Service"
          description="Pas d’engagement de durée minimale pour l’Utilisateur."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
            <p>
              L’Utilisateur peut cesser d’utiliser le Service à tout moment, sans formalité, en effaçant ses données
              locales et, le cas échéant, en demandant la suppression de son compte. Aucune durée minimale d’utilisation
              n’est requise et aucune suppression automatique de compte pour inactivité n’est appliquée à ce jour.
            </p>
            <p>
              En cas d’usage abusif, frauduleux ou contraire aux présentes conditions, l’Éditeur peut suspendre un
              compte. La suspension est notifiée à l’adresse e-mail du compte, avec indication du motif ; l’Utilisateur
              peut contester cette décision ou demander la suppression de ses données en écrivant à{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={INLINE_LINK}>{CONTACT_EMAIL}</a>.
            </p>
            <p>
              Si l’Éditeur décidait d’arrêter définitivement le Service, un préavis d’au moins {TERMS_NOTICE_DAYS} jours
              serait publié sur le site et adressé par e-mail aux comptes connectés, afin de permettre à chacun de
              télécharger un fichier de sauvegarde de ses données avant la fermeture.
            </p>
          </div>
        </Card>

        <Card
          large
          id="modifications"
          title="11. Modification des présentes conditions"
          description="Une version datée est toujours consultable ici."
        >
          <p className="text-base leading-relaxed text-base-content/85">
            L’Éditeur peut mettre à jour ces conditions pour tenir compte d’évolutions légales ou du Service. La version
            en vigueur est celle publiée sur cette page, avec sa date et son numéro de version. Les ajustements mineurs
            (corrections, évolutions techniques sans incidence sur les droits des utilisateurs) prennent effet dès leur
            publication ; les modifications substantielles sont annoncées sur le site et par e-mail aux comptes au moins{' '}
            {TERMS_CHANGE_NOTICE_DAYS} jours avant leur entrée en vigueur.
          </p>
        </Card>

        <Card
          large
          id="droit"
          title="12. Droit applicable et contact"
          description="Pour toute question, demande de suppression ou contestation."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
            <p>
              Les présentes conditions sont régies par le <span className="font-semibold text-base-content">droit togolais</span>,
              notamment la loi n° 2019-014 relative à la protection des données personnelles. En cas de litige,
              l’Utilisateur s’efforce d’abord de trouver une solution amiable en écrivant à l’Éditeur ; à défaut
              d’accord, les tribunaux compétents de Lomé sont seuls compétents.
            </p>
            <p>
              Éditeur : {SITE_PUBLISHER_NAME} ({SITE_PUBLISHER_ROLE}). Contact :{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className={INLINE_LINK}>{CONTACT_EMAIL}</a>. Les demandes et
              signalements reçoivent une réponse dans un délai raisonnable, en principe sous {TERMS_RESPONSE_DAYS} jours.
            </p>
          </div>
        </Card>
      </div>
    </>
  );
}
