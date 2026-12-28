# Single Sign-On (SSO)
<!-- llms-description: Überblick über Single Sign-On mit OIDC und SAML: Voraussetzungen, Anbieter, automatische Erkennung, Berechtigungszuordnung und Kontoverknüpfung. -->

Attraccess unterstützt Single Sign-On (SSO) über zwei Protokolle: **OpenID Connect (OIDC)** und **SAML**. Damit können sich Ihre Benutzer mit ihrem bestehenden Organisationskonto anmelden.

## Voraussetzungen

- [HTTPS muss konfiguriert sein](installation/ssl-setup.md) (SSO-Anbieter erfordern sichere Verbindungen)
- SSO-Modul muss in Ihrer Lizenz enthalten sein
- Berechtigung **Systemkonfiguration verwalten**

## Unterstützte Protokolle

| Protokoll | Anwendungsfall                        | Beispiel-Anbieter                               |
| --------- | ------------------------------------- | ----------------------------------------------- |
| **OIDC**  | Moderne Webanwendungen                | Authentik, Keycloak, Azure AD, Google Workspace |
| **SAML**  | Unternehmen und Bildungseinrichtungen | Authentik, Keycloak, Azure AD, Shibboleth       |

## Anbieter konfigurieren

1. Öffnen Sie **Einstellungen** in der Seitenleiste und wählen Sie den Bereich **Single Sign-on**
2. Klicken Sie auf **Neuen Anbieter hinzufügen**
3. Wählen Sie den Typ (OIDC oder SAML)
4. Füllen Sie die Konfiguration aus

Detaillierte Anleitungen:

- [OIDC einrichten](user-management/sso-oidc.md)
- [SAML einrichten](user-management/sso-saml.md)

## Automatische Erkennung

Attraccess bietet automatische Erkennung für verbreitete OIDC-Anbieter:

- **Authentik** – Geben Sie Host und Anwendungsname ein
- **Keycloak** – Geben Sie Host und Realm ein
- **OpenID Configuration** – URL zur `.well-known/openid-configuration` eingeben

Die Erkennung füllt alle URL-Felder (Issuer, Authorization, Token, UserInfo) automatisch aus.

## Berechtigungszuordnung

SSO-Anbieter können Benutzerberechtigungen automatisch steuern. Wenn Ihr Anbieter Rollen oder Gruppen übergibt, können Sie diese den vier Attraccess-[Systemberechtigungen](user-management/permissions.md) zuordnen.

Beispiel: Die OIDC-Rolle `attraccess_admin` wird der Berechtigung **Benutzer verwalten** zugeordnet.

## Kontoverknüpfung

Wenn ein Benutzer bereits ein lokales Konto hat und sich erstmals über SSO anmeldet, kann das bestehende Konto mit dem SSO-Anbieter verknüpft werden. Dazu wird die E-Mail-Adresse und das lokale Passwort zur Bestätigung abgefragt.

Standardmäßig wird ein bestehendes Konto mit derselben E-Mail-Adresse nie automatisch verknüpft. Das gilt für jede SSO-Anmeldung ohne Bindung an den jeweiligen Anbieter, für OIDC und SAML, unabhängig vom Zustand des bestehenden Kontos. Der Benutzer muss die Verknüpfung immer mit dem lokalen Passwort des Kontos bestätigen. Die Abfrage erlaubt 3 Passwortversuche, und jede Verknüpfungsanfrage ist nur einmal verwendbar; danach, oder nach 10 Minuten, meldet sich der Benutzer erneut per SSO an, um eine neue zu erhalten. Wiederholt falsche Passwörter zählen außerdem zur normalen Kontosperre. Jeder Benutzer kann mit höchstens einem SSO-Anbieter verknüpft sein. OIDC-E-Mail-Adressen, die der Identity Provider als nicht verifiziert markiert (`email_verified=false`), werden nie zur Verknüpfung verwendet; gehört eine solche Adresse bereits zu einem Konto, wird die Anmeldung abgelehnt (siehe [OIDC](user-management/sso-oidc.md)).

### Über bestätigte E-Mail verknüpfen

Für einen OIDC-Anbieter können Sie **Bestehende Konten über bestätigte E-Mail verknüpfen** einschalten (Anbieter bearbeiten, Abschnitt **Bestehende Konten verknüpfen**). Ein Konto wird dann bei der ersten SSO-Anmeldung ohne Passwort verknüpft, wenn der Anbieter für dessen E-Mail-Adresse `email_verified=true` sendet. Das gilt auch für eingeladene oder importierte Personen, die ihre Einladung nie angenommen haben. Sie können deren Zugänge also schon vor der ersten Anmeldung vorbereiten. Danach wird das Konto an der Benutzer-ID des Anbieters erkannt; eine spätere Änderung der E-Mail-Adresse spielt keine Rolle.

- Schalten Sie es nur ein, wenn der Anbieter `email_verified=true` ausschließlich für Adressen sendet, die der Person nachweislich gehören. Wer die Adresse beim Anbieter kontrolliert, erhält das Konto.
- Nicht so verknüpft werden deaktivierte Konten, Konten mit Zwei-Faktor-Authentifizierung, Konten mit einer Berechtigung zum Verwalten von Benutzern oder System und Konten mit Passwort, deren E-Mail-Adresse nie bestätigt wurde. Sie brauchen weiterhin das Passwort.
- Das lokale Passwort wird entfernt, offene Einladungs- und Rücksetzlinks werden ungültig, und offene Sitzungen enden.
- Das Audit-Protokoll hält jede Verknüpfung fest.

**Identitätsanbieter wechseln:** Schalten Sie zusätzlich **Auch Konten übernehmen, die mit einer anderen SSO-Identität verknüpft sind** ein. Konten des bisherigen Anbieters ziehen dann bei der ersten Anmeldung mit dem neuen um. Sie verlieren die Rollen, die der bisherige Anbieter vergeben hat; richten Sie deshalb zuerst die Rollenzuordnungen des neuen Anbieters ein. Dessen Issuer muss vom Server aus über HTTPS erreichbar sein; sonst klappt die Anmeldung zwar, aber Gruppen im ID-Token werden ignoriert. Behalten Sie ein Administratorkonto mit Passwort: Administratoren werden nicht übernommen. Um eines umzuziehen, lassen Sie einen anderen Administrator die Verwaltungsrollen entziehen, melden Sie sich mit dem neuen Anbieter an und lassen Sie sich die Rollen wieder geben. Schalten Sie die Option aus, wenn alle umgezogen sind; sonst könnte jemand, der die E-Mail-Adresse eines früheren Mitglieds erhält, dessen Konto übernehmen.

## Mehrere Anbieter

Sie können mehrere SSO-Anbieter gleichzeitig konfigurieren. Benutzer sehen auf der Anmeldeseite Schaltflächen für jeden konfigurierten Anbieter.

## Siehe auch

- [OIDC einrichten](user-management/sso-oidc.md)
- [SAML einrichten](user-management/sso-saml.md)
- [Berechtigungen](user-management/permissions.md)
- [SSL einrichten](installation/ssl-setup.md)

## Lokale und zentrale Abmeldung

**Abmelden** beendet nur die aktuelle Attraccess-Sitzung. **Überall abmelden** fordert zusätzlich den SSO-Anbieter auf, seine Sitzung zu beenden und die Abmeldung an andere Anwendungen weiterzugeben. Der Anbieter entscheidet, welche Anwendungen teilnehmen. Ein Abbruch oder Fehler beim Anbieter stellt die Attraccess-Sitzung niemals wieder her und bestätigt keine Abmeldung von anderen Anwendungen.

Beide Aktionen stehen im Kontomenü und auf angemeldeten Kioskbildschirmen bereit. Bei lokalen Anmeldungen, älteren Sitzungen oder fehlender Abmeldekonfiguration ist die zentrale Abmeldung mit einer Erklärung deaktiviert. Melden Sie sich nach der Einrichtung erneut über SSO an. Die automatische Kioskabmeldung bei Inaktivität bleibt lokal.

Anbieternachrichten beenden nur passende SSO-Sitzungen. Eine sitzungsspezifische Nachricht erhält andere Geräte, lokale Sitzungen, API-Tokens und andere Anbieteridentitäten. Eine benutzerweite Nachricht beendet nur Sitzungen dieser Anbieteridentität. Die bestehenden Provisioning-Abmelde-APIs behalten ihr kontoweites Verhalten.

Die konfigurierte Anwendungs-URL bestimmt die öffentlichen API-Callbacks. Liegt das Frontend auf einem anderen Host, setzen Sie `ATTRACCESS_FRONTEND_URL` auf dessen vertrauenswürdige öffentliche URL. Abgeschlossene Austauschvorgänge kehren zu dessen Startseite zurück. Registrieren Sie die exakten API-URLs aus dem Anbieterformular. Vom Client vorgegebene Rücksprungziele werden nicht akzeptiert.
