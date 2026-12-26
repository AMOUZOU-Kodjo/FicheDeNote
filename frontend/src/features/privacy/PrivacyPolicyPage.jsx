import { Link } from 'react-router-dom';
import { Mail } from 'lucide-react';
import { Card } from '../../components/Card.jsx';
import { LegalTable } from '../../components/LegalTable.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { PRIVACY_CONTACT_EMAIL } from '../../config/privacy.js';

const SECTIONS = [
  { id: 'collecte', label: 'Informations enregistrées' },
  { id: 'stockage', label: 'Cookies et appareil' },
  { id: 'mesure', label: 'Mesure et hébergement' },
  { id: 'duree', label: 'Durées de conservation' },
  { id: 'suppression', label: 'Suppression et contact' },
];

export function PrivacyPolicyPage() {
  return (
    <>
      <PageHeader
        large
        title="Politique de confidentialité"
        subtitle="Ce que « Carnet de notes » enregistre, pourquoi, combien de temps et comment le supprimer."
      />

      <div className="space-y-6">
        <Card
          large
          title="En résumé"
          description="Une application pensée pour fonctionner d’abord sur votre appareil."
        >
          <ul className="list-disc space-y-2.5 pl-5 text-base leading-relaxed text-base-content/85">
            <li><span className="font-semibold text-base-content">Aucune publicité, aucun outil de mesure d’audience et aucun traceur de suivi.</span> L’interface et les polices sont intégrées à l’application : aucun service externe n’est appelé pour afficher les pages.</li>
            <li>Vos classes, vos élèves et vos notes sont enregistrés <span className="font-semibold text-base-content">sur votre appareil</span> et restent utilisables même sans connexion Internet.</li>
            <li>Les données ne quittent votre appareil <span className="font-semibold text-base-content">que si vous créez un compte et activez la synchronisation</span>. Elles sont alors transmises à notre serveur uniquement pour les retrouver sur un autre appareil.</li>
            <li>Aucune donnée d’élève n’est vendue, louée ou partagée à des fins commerciales.</li>
          </ul>
          <p className="mt-3 text-base leading-relaxed text-base-content/85">
            Un bandeau vous propose « Accepter » et « Refuser » avec la même visibilité. Aucun élément non indispensable
            n’est activé avant votre choix, et le refus ne bloque aucune fonctionnalité. Vous pouvez modifier votre
            décision à tout moment avec « Gérer les cookies » dans le pied de page ; votre choix est mémorisé 6 mois
            puis vous est de nouveau proposé.
          </p>
          <nav aria-label="Sections de la politique" className="mt-4 flex flex-wrap gap-2">
            {SECTIONS.map(({ id, label }) => (
              <a key={id} href={`#${id}`} className="link link-primary inline-flex min-h-11 items-center px-2 text-base">{label}</a>
            ))}
          </nav>
        </Card>

        <Card
          large
          id="collecte"
          title="1. Informations enregistrées par le service"
          description="La liste complète de ce que vous saisissez, pourquoi et où cela est conservé."
        >
          <LegalTable
            headers={['Écran utilisé', 'Informations enregistrées', 'Pourquoi', 'Où elles sont conservées']}
            rows={[
              [
                'Compte enseignant (facultatif, Paramètres)',
                'Adresse e-mail, nom facultatif et mot de passe protégé de manière à ne jamais être lisible en clair.',
                'Créer et protéger votre compte, et retrouver vos données sur un autre appareil.',
                'Sur le serveur sécurisé, et sur votre appareil pour vous garder connecté.',
              ],
              [
                'Profil et établissement (Paramètres, Documents)',
                'Nom de l’enseignant, nom de l’établissement, devise, mentions, titres des signatures et logo facultatif.',
                'Préremplir l’en-tête professionnel des fiches et des documents.',
                'Sur votre appareil ; également sur le serveur si la synchronisation est active.',
              ],
              [
                'Classes et organisation (Classes)',
                'Années scolaires, périodes, classes, matières, cours, coefficients et évaluations (intitulé, date, barème).',
                'Organiser vos classes et calculer moyennes, rangs et statistiques.',
                'Sur votre appareil ; également sur le serveur si la synchronisation est active.',
              ],
              [
                'Élèves (Élèves)',
                'Nom, prénoms et sexe ; le matricule et la date de naissance sont facultatifs ; redoublant et archivage.',
                'Identifier les élèves et éditer leurs fiches.',
                'Sur votre appareil ; également sur le serveur si la synchronisation est active.',
              ],
              [
                'Notes et présence (Saisie des notes)',
                'Note obtenue et situation : présent, absence justifiée, absence non justifiée ou dispense.',
                'Calculer les moyennes, les rangs, les appréciations et les documents imprimables.',
                'Sur votre appareil ; également sur le serveur si la synchronisation est active.',
              ],
              [
                'Présentation des documents (Documents)',
                'Colonnes affichées et leurs titres, choix des statistiques, en-tête, signatures et logo éventuel.',
                'Personnaliser les quatre documents proposés (fiches PDF A4 portrait et classeurs Excel).',
                'Sur votre appareil ; également sur le serveur si la synchronisation est active.',
              ],
              [
                'Fichiers enregistrés ou importés (Documents, Paramètres)',
                'Fichier de sauvegarde, modèle de document, PDF et Excel générés.',
                'Conserver une copie, restaurer vos données ou les transférer.',
                'Traités uniquement sur votre appareil : aucun fichier n’est envoyé automatiquement.',
              ],
              [
                'Informations techniques de connexion',
                'Adresse IP utilisée brièvement pour protéger les comptes, date et heure de connexion, identifiant de session.',
                'Sécuriser les comptes, limiter les abus et assurer la synchronisation.',
                'Mémoire temporaire du serveur (15 minutes) et session sur votre appareil ; l’adresse IP n’est pas inscrite dans la base de données.',
              ],
            ]}
          />
          <p className="mt-4 text-base leading-relaxed text-base-content/85">
            Les élèves pouvant être mineurs, ne saisissez que les champs réellement nécessaires : le matricule et la
            date de naissance restent facultatifs. Pour toute question concernant les données d’un élève, vous pouvez
            écrire à l’adresse de contact indiquée plus bas.
          </p>
        </Card>

        <Card
          large
          id="stockage"
          title="2. Cookies et données gardées sur votre appareil"
          description="Uniquement ce qui est indispensable pour vous connecter et travailler hors ligne."
        >
          <LegalTable
            headers={['Élément', 'À quoi il sert', 'Combien de temps']}
            rows={[
              [
                'Cookie de connexion',
                'Petit fichier indispensable pour rester connecté sans ressaisir votre mot de passe à chaque page. Il n’est pas accessible aux scripts du site.',
                '30 jours au maximum après la connexion ; renouvelé lors de l’utilisation ; effacé à la déconnexion ou au changement de mot de passe.',
              ],
              [
                'Session de connexion sur l’appareil',
                'Mémorise le compte connecté (identifiant, adresse e-mail, nom) pour afficher votre profil.',
                'Jusqu’à la déconnexion ; la session côté serveur expire après 15 minutes.',
              ],
              [
                'Profil et préférences de l’appareil',
                'Mémorise votre nom, votre établissement, vos derniers choix (classe, cours, période, élève) et l’ouverture ou la réduction du menu.',
                'Jusqu’à la réinitialisation dans Paramètres ou l’effacement des données du site dans le navigateur.',
              ],
              [
                'Carnet de notes de cet appareil',
                'Conserve vos classes, élèves, notes, modèles, changements en attente d’envoi et écarts à vérifier lorsque vous utilisez la synchronisation.',
                'Jusqu’à « Réinitialiser toutes les données locales » dans Paramètres ou l’effacement des données du site.',
              ],
              [
                'Copie hors ligne de l’application',
                'Garde l’interface, les polices et les icônes sur l’appareil pour permettre le fonctionnement sans Internet.',
                'Jusqu’à la mise à jour de l’application ou l’effacement des données du site.',
              ],
              [
                'Votre choix sur les cookies',
                'Mémorise votre décision « Accepter » ou « Refuser » pour ne pas vous la redemander à chaque visite.',
                '6 mois, puis la demande vous est renouvelée.',
              ],
            ]}
          />
          <p className="mt-4 text-base leading-relaxed text-base-content/85">
            Tous ces éléments sont nécessaires au fonctionnement du service. Aucun cookie publicitaire ou de mesure
            d’audience n’est déposé.
          </p>
        </Card>

        <Card
          large
          id="mesure"
          title="3. Outils de mesure, destinataires et journaux"
          description="Aucun partenaire publicitaire ou analytique n’est intégré."
        >
          <div className="space-y-3 text-base leading-relaxed text-base-content/85">
            <p>
              <span className="font-semibold text-base-content">Outils de mesure : aucun.</span> Le service n’utilise
              ni outil de mesure d’audience, ni pixel publicitaire, ni script provenant d’un tiers, ni police chargée
              depuis un site externe. Aucun cookie de suivi n’est déposé.
            </p>
            <p>
              <span className="font-semibold text-base-content">Prestataires d’hébergement :</span> Cloudflare Pages
              héberge l’interface du site, Render héberge le serveur de synchronisation et Neon héberge la base de
              données si vous activez la synchronisation. Ces prestataires traitent les données uniquement pour
              assurer l’hébergement et la synchronisation ; ils ne les utilisent ni pour de la publicité ni pour
              établir des profils.
            </p>
            <p>
              <span className="font-semibold text-base-content">Journaux techniques :</span> les noms d’élèves et les
              notes ne sont jamais inscrits dans les journaux du service. Les hébergeurs peuvent conserver des
              informations techniques habituelles (adresse IP, date, page consultée) selon leurs propres durées.
              L’adresse IP n’est pas enregistrée dans la base de données du carnet.
            </p>
            <p>
              À ce jour, la réinitialisation d’un mot de passe ne déclenche pas l’envoi automatique d’un e-mail :
              aucune adresse n’est transmise à un service d’envoi de messages.
            </p>
          </div>
        </Card>

        <Card
          large
          id="duree"
          title="4. Combien de temps les données sont conservées"
          description="Aucune suppression automatique n’est programmée : vous restez maître de vos données."
        >
          <LegalTable
            headers={['Données', 'Durée', 'Comment la conservation prend fin']}
            rows={[
              [
                'Saisies sur votre appareil',
                'Indéfiniment, tant que vous utilisez l’application.',
                'Bouton « Réinitialiser toutes les données locales » dans Paramètres, effacement des données du site dans le navigateur ou désinstallation.',
              ],
              [
                'Données synchronisées sur le serveur (établissement, élèves, notes, modèles et historique des changements)',
                'Tant que le compte existe ; aucune suppression automatique.',
                'Suppression du compte et des données associées sur demande à l’adresse de contact ci-dessous.',
              ],
              [
                'Mot de passe protégé',
                'Tant que le compte existe.',
                'Suppression du compte ou changement de mot de passe.',
              ],
              [
                'Connexion (cookie et session)',
                '30 jours maximum pour le cookie de connexion ; 15 minutes pour la session côté serveur.',
                'Déconnexion, expiration, changement de mot de passe ou suppression du compte.',
              ],
              [
                'Lien de réinitialisation du mot de passe',
                '30 minutes, utilisable une seule fois.',
                'Utilisation ou expiration.',
              ],
              [
                'Tentatives de connexion (adresse IP)',
                '15 minutes, en mémoire temporaire uniquement.',
                'Expiration ou redémarrage du serveur ; jamais inscrites dans la base de données.',
              ],
            ]}
          />
        </Card>

        <Card
          large
          id="suppression"
          title="5. Supprimer vos données et nous contacter"
          description="Deux niveaux : votre appareil, que vous gérez directement, et le serveur, sur demande."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-field border border-base-300 bg-base-200/40 p-4">
              <h3 className="text-lg font-semibold text-base-content">Sur cet appareil (immédiat)</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-base leading-relaxed text-base-content/85">
                <li>Ouvrez <Link to="/settings" className="link link-primary inline-flex min-h-11 items-center">Paramètres</Link>, puis cliquez sur « Réinitialiser toutes les données locales » pour effacer classes, élèves, notes, modèles et changements en attente.</li>
                <li>« Se déconnecter » met fin à la session sur cet appareil ; les données du carnet y restent enregistrées.</li>
                <li>Pour effacer aussi le cookie, la copie hors ligne et les préférences, utilisez « Effacer les données du site » dans votre navigateur (ou désinstallez l’application).</li>
              </ol>
            </div>
            <div className="rounded-field border border-base-300 bg-base-200/40 p-4">
              <h3 className="text-lg font-semibold text-base-content">Sur le serveur (sur demande)</h3>
              <p className="mt-3 text-base leading-relaxed text-base-content/85">
                La suppression définitive du compte et de toutes les données synchronisées est aujourd’hui traitée
                manuellement sur demande : elle n’est pas encore proposée par un bouton dans l’application.
              </p>
              <p className="mt-2 text-base leading-relaxed text-base-content/85">
                Écrivez à l’adresse ci-dessous en indiquant l’adresse e-mail du compte concerné (ou le nom de
                l’établissement si vous n’avez pas créé de compte, ainsi que votre qualité). La suppression est
                confirmée après traitement. Si vous souhaitez garder une copie, téléchargez d’abord un fichier de
                sauvegarde depuis Paramètres.
              </p>
              <a
                href={`mailto:${PRIVACY_CONTACT_EMAIL}?subject=${encodeURIComponent('Suppression de données — Carnet de notes')}`}
                className="btn btn-primary mt-4 min-h-11 rounded-field"
              >
                <Mail className="size-4" aria-hidden="true" />
                Demander la suppression par e-mail ({PRIVACY_CONTACT_EMAIL})
              </a>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-base-content/75">
            Conformément à la loi togolaise n° 2019-014 sur la protection des données personnelles, vous pouvez
            également contacter l’éditeur à cette même adresse pour demander l’accès, la rectification, la suppression
            ou l’opposition au traitement de données vous concernant ou concernant un élève.
          </p>
        </Card>
      </div>
    </>
  );
}
