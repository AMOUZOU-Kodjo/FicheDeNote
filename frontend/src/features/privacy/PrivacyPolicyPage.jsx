import { Link } from 'react-router-dom';
import { Card } from '../../components/Card.jsx';
import { PageHeader } from '../../components/PageHeader.jsx';
import { PRIVACY_CONTACT_EMAIL } from '../../config/privacy.js';

const SECTIONS = [
  { id: 'collecte', label: 'Données collectées' },
  { id: 'stockage', label: 'Cookies et stockage local' },
  { id: 'mesure', label: 'Mesure et tiers' },
  { id: 'duree', label: 'Durées de conservation' },
  { id: 'suppression', label: 'Suppression et contact' },
];

function Table({ headers, rows }) {
  return (
    <div className="overflow-x-auto rounded-field border border-base-300">
      <table className="table table-sm w-full min-w-[36rem] text-sm">
        <thead>
          <tr className="bg-base-200/70 text-base-content">
            {headers.map((header) => <th key={header} className="whitespace-nowrap font-semibold">{header}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className={cellIndex === 0 ? 'font-medium text-base-content' : 'text-base-content/80'}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <>
      <PageHeader
        title="Politique de confidentialité"
        subtitle="Ce que « Carnet de notes » collecte réellement, pourquoi, combien de temps et comment le supprimer."
      />

      <div className="space-y-6">
        <Card title="En résumé" description="Une application pensée pour fonctionner d’abord sur votre appareil.">
          <ul className="list-disc space-y-2 pl-5 text-sm text-base-content/80">
            <li><span className="font-medium text-base-content">Aucun outil de mesure d’audience, aucun cookie publicitaire, aucun traceur tiers.</span> Les polices et l’interface sont embarquées dans l’application.</li>
            <li>Toutes vos saisies sont enregistrées <span className="font-medium text-base-content">sur votre appareil</span> et restent utilisables en mode avion.</li>
            <li>Les données ne quittent l’appareil <span className="font-medium text-base-content">que si vous créez un compte et activez la synchronisation</span> : elles sont alors envoyées à notre serveur pour être conservées et récupérées sur un autre appareil.</li>
            <li>Aucune donnée d’élève n’est vendue ni partagée à des fins commerciales.</li>
          </ul>
          <nav aria-label="Sections de la politique" className="mt-4 flex flex-wrap gap-2">
            {SECTIONS.map(({ id, label }) => (
              <a key={id} href={`#${id}`} className="link link-primary text-sm">{label}</a>
            ))}
          </nav>
        </Card>

        <Card
          id="collecte"
          title="1. Données que le site collecte vraiment"
          description="Liste exhaustive des formulaires et saisies de l’application ; aucun autre champ n’est demandé."
        >
          <Table
            headers={['Formulaire / écran', 'Données saisies', 'Pourquoi', 'Où elles vont']}
            rows={[
              [
                'Compte enseignant (Paramètres)',
                'Adresse e-mail, nom (facultatif), mot de passe (stocké haché avec scrypt, jamais en clair).',
                'Créer et protéger un compte, rattacher les données locales, synchroniser entre appareils.',
                'Base de données du serveur + session locale sur l’appareil.',
              ],
              [
                'Profil et établissement (Paramètres, Documents)',
                'Nom de l’enseignant, nom de l’établissement, devise, mentions, intitulés des signatures ; éventuellement un petit logo (PNG, JPEG ou WebP) importé dans un modèle JSON.',
                'Préremplir l’en-tête professionnel des PDF et Excel, personnaliser les documents.',
                'Stockage local ; synchronisés si un compte est connecté.',
              ],
              [
                'Classes et organisation (Classes)',
                'Années scolaires (libellé, type de périodes), périodes (numéro, poids, clôture et instantané figé), classes, matières, cours (coefficient, formule), évaluations (type, libellé, date, barème).',
                'Organiser les classes et calculer les moyennes, rangs et statistiques.',
                'Stockage local ; synchronisés si un compte est connecté.',
              ],
              [
                'Élèves (Élèves)',
                'Nom, prénoms, sexe ; matricule et date de naissance sont facultatifs ; redoublant et archivage.',
                'Identifier les élèves, produire les fiches et les statistiques par sexe.',
                'Stockage local ; synchronisés si un compte est connecté.',
              ],
              [
                'Notes (Saisie des notes)',
                'Valeur de chaque note et statut : présent, absence justifiée, absence non justifiée ou dispense.',
                'Calculer moyennes, rangs, appréciations et documents imprimables.',
                'Stockage local ; synchronisés si un compte est connecté.',
              ],
              [
                'Modèle de documents (Documents)',
                'Colonnes affichées et leurs libellés, affichage des évaluations et des statistiques, en-tête, signatures, logo éventuel.',
                'Personnaliser les quatre documents exportés (PDF A4 portrait et Excel).',
                'Stockage local ; synchronisés si un compte est connecté.',
              ],
              [
                'Fichiers importés / exportés (Documents, Paramètres)',
                'Fichier JSON de sauvegarde ou de modèle ; PDF et Excel générés.',
                'Conserver une copie hors ligne, restaurer ou transférer vos données.',
                'Traités uniquement dans votre navigateur : aucun fichier n’est téléversé.',
              ],
              [
                'Données techniques de connexion',
                'Adresse IP (utilisée en mémoire pour limiter les tentatives de connexion), horodatages de session, identifiants de session et jetons.',
                'Sécuriser les comptes, limiter les abus et synchroniser les changements.',
                'Mémoire du serveur (15 minutes), cookie de session et stockage local.',
              ],
            ]}
          />
          <p className="mt-3 text-xs text-base-content/70">
            Les élèves pouvant être mineurs, ne saisissez que les champs nécessaires : la date de naissance et le matricule restent facultatifs.
            Les demandes de suppression concernant un élève peuvent être adressées à la même adresse de contact.
          </p>
        </Card>

        <Card
          id="stockage"
          title="2. Cookies et stockage sur votre appareil"
          description="Un seul cookie de session et des stockages locaux nécessaires au fonctionnement hors ligne."
        >
          <Table
            headers={['Nom', 'Type', 'Durée', 'Finalité']}
            rows={[
              [
                'refresh_token',
                'Cookie HttpOnly, Secure en production, SameSite=None entre le site et l’API (Lax en développement), limité à /api/v1/auth.',
                '30 jours après la connexion ; renouvelé à chaque rafraîchissement ; effacé à la déconnexion ou à la réinitialisation du mot de passe.',
                'Conserver la connexion sans exposer le jeton au JavaScript du site.',
              ],
              [
                'carnet-notes:session',
                'localStorage',
                'Jusqu’à la déconnexion ; le jeton d’accès expire après 15 minutes.',
                'Mémoriser le jeton d’accès, l’identifiant, l’e-mail et le nom de l’enseignant connecté.',
              ],
              [
                'carnet-notes:local-profile',
                'localStorage',
                'Jusqu’à la réinitialisation locale ou l’effacement des données du site.',
                'Nom de l’enseignant, établissement, dernière sélection (classe, cours, période, élève) et e-mail du compte lié.',
              ],
              [
                'carnet-notes:sidebar-open',
                'localStorage',
                'Jusqu’à l’effacement des données du site.',
                'Mémoriser si le menu latéral est ouvert ou réduit (aucune donnée personnelle).',
              ],
              [
                'carnet-notes-<identifiant>',
                'Base IndexedDB (Dexie), une par profil.',
                'Jusqu’à « Réinitialiser toutes les données locales » ou l’effacement des données du site.',
                'Conserver localement classes, élèves, notes, modèles, file d’attente de synchronisation, conflits et métadonnées.',
              ],
              [
                'Cache PWA et cache de navigation',
                'Cache Storage du service worker.',
                'Jusqu’à la mise à jour de l’application ou l’effacement des données du site.',
                'Stocker l’interface, les polices embarquées (Quicksand, Noto Sans), les icônes et les pages déjà consultées pour le mode avion.',
              ],
            ]}
          />
        </Card>

        <Card
          id="mesure"
          title="3. Outils de mesure et destinataires"
          description="Aucun tiers marketing ou analytique n’est intégré."
        >
          <div className="space-y-3 text-sm text-base-content/80">
            <p>
              <span className="font-medium text-base-content">Outils de mesure : aucun.</span> Le site n’utilise ni Google Analytics,
              ni Matomo, ni Plausible, ni pixel publicitaire, ni script de tiers, ni police chargée depuis un service externe.
              Aucun cookie de suivi n’est déposé.
            </p>
            <p>
              <span className="font-medium text-base-content">Destinataires techniques :</span> Cloudflare Pages héberge les fichiers
              statiques de l’interface ; Render héberge l’API ; Neon (PostgreSQL) conserve la base de données si vous synchronisez.
              Ces prestataires ne reçoivent que les données nécessaires à l’hébergement et à la synchronisation, et ne les utilisent
              pas à des fins publicitaires.
            </p>
            <p>
              <span className="font-medium text-base-content">Journaux :</span> l’application n’écrit ni les noms d’élèves ni les notes
              dans ses journaux. Les hébergeurs peuvent conserver des journaux techniques standards (adresse IP, date, requête)
              selon leurs propres durées. L’adresse IP n’est pas enregistrée dans la base de données de l’application.
            </p>
            <p>
              À ce jour, la fonction « mot de passe oublié » ne délivre pas d’e-mail automatique : aucune adresse n’est transmise
              à un service d’envoi d’e-mails.
            </p>
          </div>
        </Card>

        <Card
          id="duree"
          title="4. Combien de temps les données sont conservées"
          description="Aucune purge automatique n’est programmée ; la suppression est explicite."
        >
          <Table
            headers={['Données', 'Durée', 'Fin de conservation']}
            rows={[
              [
                'Saisies sur l’appareil (IndexedDB)',
                'Indéfiniment tant que vous utilisez l’application.',
                'Bouton « Réinitialiser toutes les données locales » dans Paramètres, effacement des données du site dans le navigateur ou désinstallation.',
              ],
              [
                'Données synchronisées sur le serveur (établissement, élèves, notes, modèles et journal des opérations appliquées)',
                'Tant que le compte existe ; aucun effacement automatique.',
                'Suppression du compte et des données associées sur demande à l’adresse ci-dessous.',
              ],
              [
                'Mot de passe (haché)',
                'Tant que le compte existe.',
                'Suppression du compte ou changement de mot de passe.',
              ],
              [
                'Cookie refresh_token',
                '30 jours maximum, renouvelé à chaque rafraîchissement.',
                'Déconnexion, réinitialisation du mot de passe ou expiration.',
              ],
              [
                'Jeton d’accès',
                '15 minutes.',
                'Expiration ou déconnexion.',
              ],
              [
                'Jeton de réinitialisation de mot de passe',
                '30 minutes, à usage unique.',
                'Utilisation ou expiration.',
              ],
              [
                'Tentatives de connexion (adresse IP)',
                '15 minutes, en mémoire serveur uniquement.',
                'Expiration de la fenêtre ou redémarrage du serveur ; jamais écrit dans la base.',
              ],
            ]}
          />
        </Card>

        <Card
          id="suppression"
          title="5. Supprimer vos données et me contacter"
          description="Deux niveaux : l’appareil, que vous gérez directement, et le serveur, sur demande."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-field border border-base-300 bg-base-200/40 p-4">
              <h3 className="font-semibold text-base-content">Sur cet appareil (immédiat)</h3>
              <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-base-content/80">
                <li>Ouvrez <Link to="/settings" className="link link-primary">Paramètres</Link>, puis cliquez sur « Réinitialiser toutes les données locales » pour effacer classes, élèves, notes, modèles et changements en attente.</li>
                <li>« Se déconnecter » efface la session locale et le cookie ; les données locales restent sur l’appareil.</li>
                <li>Pour effacer aussi le cookie, le cache PWA et les préférences, utilisez « Effacer les données du site » dans votre navigateur (ou désinstallez la PWA).</li>
              </ol>
            </div>
            <div className="rounded-field border border-base-300 bg-base-200/40 p-4">
              <h3 className="font-semibold text-base-content">Sur le serveur (sur demande)</h3>
              <p className="mt-2 text-sm text-base-content/80">
                La suppression définitive du compte et de toutes les données synchronisées est aujourd’hui traitée
                manuellement sur demande : elle n’est pas encore disponible par un bouton dans l’application.
              </p>
              <p className="mt-2 text-sm text-base-content/80">
                Écrivez-moi en précisant l’adresse e-mail du compte concerné (ou le nom de l’établissement si vous
                n’avez pas créé de compte) ; je confirme la suppression après traitement. Pensez à télécharger une
                sauvegarde fichier avant d’envoyer la demande si vous souhaitez conserver une copie.
              </p>
              <a
                href={`mailto:${PRIVACY_CONTACT_EMAIL}?subject=${encodeURIComponent('Suppression de données — Carnet de notes')}`}
                className="btn btn-primary btn-sm mt-3 min-h-11 rounded-field"
              >
                {PRIVACY_CONTACT_EMAIL}
              </a>
            </div>
          </div>
          <p className="mt-4 text-xs text-base-content/70">
            Conformément aux attentes de la loi togolaise n° 2019-014 sur la protection des données personnelles,
            vous pouvez également me contacter à cette adresse pour demander l’accès, la rectification ou la
            suppression de données vous concernant ou concernant un élève.
          </p>
        </Card>
      </div>
    </>
  );
}
