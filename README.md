# Tidal til Samsung Tizen (TizenBrew-modul)

Åbner TIDALs officielle webafspiller (listen.tidal.com) som en app på tv'et og gør den styrbar med fjernbetjeningen. Du logger ind med din egen Tidal-konto. Modulet ændrer kun betjeningen og rører ikke ved Tidals afspilning.

## Fjernbetjening

| Knap | Funktion |
|---|---|
| Piletaster | Flyt markeringen mellem knapper og links |
| OK | Vælg |
| Tilbage | Forlad søgefeltet / gå en side tilbage |
| Play/Pause | Afspil / pause |
| Næste / Forrige (eller spol frem/tilbage) | Skift nummer |
| Rød (A) | Gå til søgning |
| Grøn (B) | Gå til afspillerknapperne |

## Installation

1. Opret et gratis repository på GitHub, fx `tidal-tizen`, og upload de tre filer: `package.json`, `userScript.js` og `README.md`.
2. Åbn TizenBrew på tv'et, og vælg **Add Module** (Tilføj modul).
3. Hvis du bliver spurgt om kilde, så vælg GitHub. Indtast `dit-brugernavn/tidal-tizen`.
4. Start "Tidal" fra TizenBrews liste og log ind.

## Vigtigt: sæt kvaliteten til lav

Modulet kører i sin egen browser-session. Kvalitetsindstillingen fra tv'ets Internet-app følger derfor ikke med. Efter første login skal du gå til **Indstillinger → Streaming** og vælge en lav kvalitet ("Low" eller "High", ikke "Max"). Ellers er der ingen lyd.

## Kendte begrænsninger

- Tidal kan ændre sin hjemmeside. Så kan play/næste-knapperne holde op med at virke, indtil scriptet bliver opdateret.
- Lyden er AAC i lav eller normal kvalitet. Lossless og hi-res kan tv'ets browser ikke afspille.
- Musikvideoer er ikke testet.
