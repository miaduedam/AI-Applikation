import { useState, useRef, useEffect } from 'react';

const NIVEAU_FARVE = {
  høj: '#22c55e',
  middel: '#eab308',
  lav: '#ef4444',
};

const NIVEAU_BAGGRUND = {
  høj: '#f0fdf4',
  middel: '#fefce8',
  lav: '#fef2f2',
};

const RUBRIK = [
  {
    id: 'K1',
    navn: 'Virksomhedsindsigt og daglig drift',
    vaegt: 15,
    niveauer: {
      høj: 'Nuanceret indblik i struktur, arbejdsgange, kultur og samarbejde fra flere vinkler. Eleven forstår, hvordan dele hænger sammen.',
      middel: 'God beskrivelse af virksomhedens daglige arbejde med konkrete eksempler. Forståelsen for kerneopgaver er tydelig.',
      lav: 'Overfladisk og primært faktuel beskrivelse. Intet reelt indblik i drift, kultur eller teamsamarbejde.',
    },
  },
  {
    id: 'K2',
    navn: 'Faglig kompetence og læringsmål',
    vaegt: 30,
    niveauer: {
      høj: 'Metoder anvendes, begrundes og reflekteres over. Konkrete leverancer dokumenterer faglig kompetence. Fagligt og tværfagligt samarbejde er velbeskrevet med professionel tilgang.',
      middel: 'Tekniske og analytiske metoder bruges og beskrives med eksempler. Samarbejde og ny læring er til stede. Planlægning og kommunikation er del af rollen.',
      lav: 'Faglige metoder nævnes sporadisk eller uden begrundelse. Ingen synlig kompetenceudvikling eller struktureret arbejdstilgang.',
    },
  },
  {
    id: 'K3',
    navn: 'Teori–praksis-kobling',
    vaegt: 20,
    niveauer: {
      høj: 'Flere teorier og modeller kobles analytisk og velbegrundet til konkrete opgaver, valg og oplevelser. Koblingerne forklarer og forstår – ikke blot nævner.',
      middel: 'Én eller to teorier eller modeller fra studiet kobles til praksis med konkrete eksempler.',
      lav: 'Ingen eller meget svag kobling til fagligt stof fra studiet. Teorier og modeller er fraværende eller kun nævnt i forbifarten.',
    },
  },
  {
    id: 'K4',
    navn: 'Refleksion og personlig udvikling',
    vaegt: 20,
    niveauer: {
      høj: 'Ægte analytisk selvrefleksion. Eleven opdager noget nyt om sig selv. Inkluderer kritisk blik og refleksion over, hvad der ikke gik som forventet. Afbalanceret og konkret udbytte for begge parter.',
      middel: 'God refleksion med konkrete eksempler og noget selvkritik. Udbytte beskrives for begge parter.',
      lav: 'Overvejende beskrivende og positiv tone. Ingen kritisk selvrefleksion. Udbytte beskrives kun for én part eller meget overfladisk.',
    },
  },
  {
    id: 'K5',
    navn: 'DARE, SHARE, CARE',
    vaegt: 15,
    niveauer: {
      høj: 'Alle tre værdier er tydeligt til stede med konkrete eksempler. SHARE er aktiv – eleven giver og bidrager, ikke blot modtager.',
      middel: 'Én eller to værdier demonstreres med konkrete eksempler fra praksis.',
      lav: 'Kerneværdierne er ikke synlige, eller nævnt blot som tomme slogans uden konkrete eksempler.',
    },
  },
];

function loadHistorik() {
  try {
    return JSON.parse(localStorage.getItem('historik') || '[]');
  } catch {
    return [];
  }
}

function saveHistorik(historik) {
  localStorage.setItem('historik', JSON.stringify(historik));
}

export default function App() {
  const [side, setSide] = useState('upload'); // 'upload' | 'resultat' | 'historik'
  const [filnavn, setFilnavn] = useState(null);
  const [rapportTekst, setRapportTekst] = useState('');
  const [loading, setLoading] = useState(false);
  const [aktivResultat, setAktivResultat] = useState(null);
  const [aktivFilnavn, setAktivFilnavn] = useState(null);
  const [fejl, setFejl] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [historik, setHistorik] = useState(loadHistorik);
  const inputRef = useRef(null);

  function læsFil(fil) {
    if (!fil || (!fil.name.endsWith('.txt') && !fil.name.endsWith('.md'))) {
      setFejl('Kun .txt og .md filer er understøttet.');
      return;
    }
    setFejl(null);
    setFilnavn(fil.name);
    const reader = new FileReader();
    reader.onload = (e) => setRapportTekst(e.target.result);
    reader.readAsText(fil, 'UTF-8');
  }

  function onDrop(e) {
    e.preventDefault();
    setDragOver(false);
    læsFil(e.dataTransfer.files[0]);
  }

  function nulstil() {
    setFilnavn(null);
    setRapportTekst('');
    setAktivResultat(null);
    setFejl(null);
    setSide('upload');
  }

  function åbnFraHistorik(entry) {
    setAktivResultat(entry.resultat);
    setAktivFilnavn(entry.filnavn);
    setSide('resultat');
  }

  function sletHistorik() {
    setHistorik([]);
    saveHistorik([]);
  }

  async function vurder() {
    if (!rapportTekst) return;
    setLoading(true);
    setFejl(null);
    try {
      const res = await fetch('http://localhost:7070/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rapport: rapportTekst }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFejl(data.fejl || 'Ukendt fejl fra serveren.');
      } else {
        const entry = {
          id: Date.now(),
          filnavn: filnavn,
          tidspunkt: new Date().toLocaleString('da-DK'),
          resultat: data,
        };
        const nyHistorik = [entry, ...historik];
        setHistorik(nyHistorik);
        saveHistorik(nyHistorik);
        setAktivResultat(data);
        setAktivFilnavn(filnavn);
        setSide('resultat');
      }
    } catch {
      setFejl('Kunne ikke kontakte serveren. Er backend kørende på port 7070?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={styles.side}>
      <header style={styles.header}>
        <div>
          <h1 style={styles.titel}>Praktikrapport Evaluator</h1>
          <p style={styles.undertitel}>Erhvervsakademi København · Datamatiker</p>
        </div>
        <div style={styles.headerNav}>
          <button
            style={{
              ...styles.navKnap,
              ...(side === 'rubrik' ? styles.navKnapAktiv : {}),
            }}
            onClick={() => setSide(side === 'rubrik' ? 'upload' : 'rubrik')}
          >
            {side === 'rubrik' ? 'Forside' : 'Rubrik'}
          </button>
          <button
            style={{
              ...styles.navKnap,
              ...(side === 'historik' ? styles.navKnapAktiv : {}),
            }}
            onClick={() => setSide(side === 'historik' ? 'upload' : 'historik')}
          >
            {side === 'historik' ? 'Forside' : <>Historik {historik.length > 0 && <span style={styles.badge}>{historik.length}</span>}</>}
          </button>
        </div>
      </header>

      <main style={styles.main}>
        {side === 'upload' && (
          <>
            <div
              style={{
                ...styles.dropzone,
                ...(dragOver ? styles.dropzoneAktiv : {}),
                ...(filnavn ? styles.dropzoneMedFil : {}),
              }}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => inputRef.current.click()}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".txt,.md"
                style={{ display: 'none' }}
                onChange={(e) => læsFil(e.target.files[0])}
              />
              {filnavn ? (
                <p style={styles.filnavn}>📄 {filnavn}</p>
              ) : (
                <>
                  <p style={styles.dropTekst}>Træk en <strong>.txt</strong> eller <strong>.md</strong> fil hertil</p>
                  <p style={styles.dropSubtekst}>eller klik for at vælge fil</p>
                </>
              )}
            </div>

            <button
              style={{ ...styles.knap, ...((!rapportTekst || loading) ? styles.knapDisabled : {}) }}
              onClick={vurder}
              disabled={!rapportTekst || loading}
            >
              {loading ? 'Vurderer...' : 'Vurdér rapport'}
            </button>

            {fejl && <div style={styles.fejlboks}><strong>Fejl:</strong> {fejl}</div>}

            {loading && (
              <div style={styles.loadingBoks}>
                <div style={styles.spinner} />
                <p>Analyserer rapport med AI – dette tager typisk 10–30 sekunder…</p>
              </div>
            )}
          </>
        )}

        {side === 'resultat' && aktivResultat && (
          <div style={styles.resultat}>
            <div style={styles.resultatHeader}>
              <button style={styles.tilbageKnap} onClick={nulstil}>← Vurdér ny rapport</button>
              {aktivFilnavn && <span style={styles.resultatFilnavn}>📄 {aktivFilnavn}</span>}
            </div>

            <section style={styles.sektion}>
              <h2 style={styles.sektionTitel}>Samlet vurdering</h2>
              <p style={styles.samlettekst}>{aktivResultat.samlet_vurdering}</p>
            </section>

            <section style={styles.sektion}>
              <h2 style={styles.sektionTitel}>Kriterier</h2>
              <div style={styles.kriterieGrid}>
                {aktivResultat.kriterier?.map((k) => (
                  <div
                    key={k.id}
                    style={{
                      ...styles.kriterieBoks,
                      borderLeftColor: NIVEAU_FARVE[k.niveau] || '#94a3b8',
                      backgroundColor: NIVEAU_BAGGRUND[k.niveau] || '#f8fafc',
                    }}
                  >
                    <div style={styles.kriterieTitelRad}>
                      <span style={styles.kriterieNavn}>{k.navn}</span>
                      <span style={{ ...styles.niveauBadge, backgroundColor: NIVEAU_FARVE[k.niveau] || '#94a3b8' }}>
                        {k.niveau}
                      </span>
                    </div>
                    <p style={styles.kriterieBegrundelse}>{k.begrundelse}</p>
                  </div>
                ))}
              </div>
            </section>

            <div style={styles.treKolonner}>
              <ListeSektion titel="Styrker" punkter={aktivResultat.styrker} farve="#22c55e" />
              <ListeSektion titel="Forbedringsområder" punkter={aktivResultat.forbedringsomraader} farve="#eab308" />
              <ListeSektion titel="Eksamensspørgsmål" punkter={aktivResultat.eksamensspoergsmaal} farve="#6366f1" />
            </div>
          </div>
        )}

        {side === 'historik' && (
          <div>
            <div style={styles.historikTopRad}>
              <h2 style={styles.historikTitel}>Historik</h2>
              {historik.length > 0 && (
                <button style={styles.sletKnap} onClick={sletHistorik}>Slet alt</button>
              )}
            </div>

            {historik.length === 0 ? (
              <div style={styles.tomHistorik}>
                <p>Ingen vurderinger endnu.</p>
              </div>
            ) : (
              <div style={styles.historikListe}>
                {historik.map((entry) => (
                  <button
                    key={entry.id}
                    style={styles.historikRad}
                    onClick={() => åbnFraHistorik(entry)}
                  >
                    <div>
                      <p style={styles.historikFilnavn}>📄 {entry.filnavn}</p>
                      <p style={styles.historikTid}>{entry.tidspunkt}</p>
                    </div>
                    <div style={styles.historikNiveauer}>
                      {entry.resultat.kriterier?.map((k) => (
                        <span
                          key={k.id}
                          title={k.navn}
                          style={{ ...styles.miniBadge, backgroundColor: NIVEAU_FARVE[k.niveau] || '#94a3b8' }}
                        >
                          {k.id}
                        </span>
                      ))}
                      <span style={styles.historikPil}>→</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {side === 'rubrik' && (
          <div>
            <div style={styles.historikTopRad}>
              <h2 style={styles.historikTitel}>Bedømmelseskriterier</h2>
            </div>
            <p style={styles.rubrikIntro}>
              Rapporten vurderes ud fra fem kriterier. Hvert kriterium tildeles et niveau:{' '}
              <strong style={{ color: NIVEAU_FARVE.lav }}>lav</strong>,{' '}
              <strong style={{ color: NIVEAU_FARVE.middel }}>middel</strong> eller{' '}
              <strong style={{ color: NIVEAU_FARVE.høj }}>høj</strong>.
            </p>
            <div style={styles.rubrikListe}>
              {RUBRIK.map((k) => (
                <div key={k.id} style={styles.rubrikKort}>
                  <div style={styles.rubrikKortHeader}>
                    <div style={styles.rubrikTitelRad}>
                      <span style={styles.rubrikId}>{k.id}</span>
                      <span style={styles.rubrikNavn}>{k.navn}</span>
                    </div>
                    <span style={styles.rubrikVaegt}>{k.vaegt}%</span>
                  </div>
                  <div style={styles.rubrikNiveauer}>
                    {['høj', 'middel', 'lav'].map((niveau) => (
                      <div
                        key={niveau}
                        style={{
                          ...styles.rubrikNiveauRad,
                          borderLeftColor: NIVEAU_FARVE[niveau],
                          backgroundColor: NIVEAU_BAGGRUND[niveau],
                        }}
                      >
                        <span style={{ ...styles.rubrikNiveauBadge, backgroundColor: NIVEAU_FARVE[niveau] }}>
                          {niveau}
                        </span>
                        <p style={styles.rubrikNiveauTekst}>{k.niveauer[niveau]}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function ListeSektion({ titel, punkter, farve }) {
  return (
    <section style={{ ...styles.sektion, flex: 1 }}>
      <h2 style={{ ...styles.sektionTitel, borderBottomColor: farve }}>{titel}</h2>
      <ul style={styles.liste}>
        {punkter?.map((p, i) => (
          <li key={i} style={styles.listePunkt}>
            <span style={{ ...styles.listePrik, backgroundColor: farve }} />
            {p}
          </li>
        ))}
      </ul>
    </section>
  );
}

const styles = {
  side: {
    fontFamily: "'Segoe UI', system-ui, sans-serif",
    minHeight: '100vh',
    backgroundColor: '#f1f5f9',
    color: '#1e293b',
  },
  header: {
    backgroundColor: '#1e3a5f',
    color: 'white',
    padding: '24px 32px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titel: {
    margin: 0,
    fontSize: '1.75rem',
    fontWeight: 700,
  },
  undertitel: {
    margin: '4px 0 0',
    fontSize: '0.95rem',
    opacity: 0.8,
  },
  headerNav: {
    display: 'flex',
    gap: 10,
  },
  navKnap: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 20px',
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#1e3a5f',
    backgroundColor: 'white',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
  },
  navKnapAktiv: {
    backgroundColor: '#e0e7ff',
    color: '#3730a3',
  },
  badge: {
    backgroundColor: '#6366f1',
    color: 'white',
    fontSize: '0.75rem',
    fontWeight: 700,
    padding: '2px 7px',
    borderRadius: 20,
  },
  main: {
    maxWidth: 900,
    margin: '0 auto',
    padding: '32px 24px',
  },
  dropzone: {
    border: '2px dashed #94a3b8',
    borderRadius: 12,
    padding: '48px 32px',
    textAlign: 'center',
    cursor: 'pointer',
    backgroundColor: 'white',
    transition: 'all 0.2s',
    marginBottom: 20,
  },
  dropzoneAktiv: {
    borderColor: '#6366f1',
    backgroundColor: '#eef2ff',
  },
  dropzoneMedFil: {
    borderColor: '#22c55e',
    borderStyle: 'solid',
    backgroundColor: '#f0fdf4',
  },
  dropTekst: {
    fontSize: '1.1rem',
    color: '#475569',
    margin: 0,
  },
  dropSubtekst: {
    fontSize: '0.9rem',
    color: '#94a3b8',
    margin: '8px 0 0',
  },
  filnavn: {
    fontSize: '1rem',
    color: '#15803d',
    fontWeight: 600,
    margin: 0,
  },
  knap: {
    display: 'block',
    width: '100%',
    padding: '14px',
    fontSize: '1rem',
    fontWeight: 600,
    color: 'white',
    backgroundColor: '#1e3a5f',
    border: 'none',
    borderRadius: 8,
    cursor: 'pointer',
    marginBottom: 24,
  },
  knapDisabled: {
    backgroundColor: '#94a3b8',
    cursor: 'not-allowed',
  },
  fejlboks: {
    backgroundColor: '#fef2f2',
    border: '1px solid #fca5a5',
    borderRadius: 8,
    padding: '12px 16px',
    color: '#b91c1c',
    marginBottom: 24,
  },
  loadingBoks: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    backgroundColor: 'white',
    borderRadius: 8,
    padding: '20px 24px',
    color: '#475569',
  },
  spinner: {
    width: 28,
    height: 28,
    border: '3px solid #e2e8f0',
    borderTopColor: '#6366f1',
    borderRadius: '50%',
    animation: 'spin 0.8s linear infinite',
    flexShrink: 0,
  },
  resultat: {
    display: 'flex',
    flexDirection: 'column',
    gap: 24,
  },
  resultatHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
  },
  resultatFilnavn: {
    fontSize: '0.9rem',
    color: '#64748b',
  },
  tilbageKnap: {
    display: 'inline-flex',
    alignItems: 'center',
    padding: '10px 20px',
    fontSize: '0.9rem',
    fontWeight: 600,
    color: '#1e3a5f',
    backgroundColor: 'white',
    border: '2px solid #1e3a5f',
    borderRadius: 8,
    cursor: 'pointer',
  },
  sektion: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: '24px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
  },
  sektionTitel: {
    margin: '0 0 16px',
    fontSize: '1.1rem',
    fontWeight: 700,
    color: '#1e3a5f',
    paddingBottom: 10,
    borderBottom: '2px solid #e2e8f0',
  },
  samlettekst: {
    lineHeight: 1.7,
    color: '#374151',
    margin: 0,
  },
  kriterieGrid: {
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
  },
  kriterieBoks: {
    borderLeft: '4px solid',
    borderRadius: '0 8px 8px 0',
    padding: '14px 16px',
  },
  kriterieTitelRad: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 12,
  },
  kriterieNavn: {
    fontWeight: 600,
    fontSize: '0.95rem',
  },
  niveauBadge: {
    color: 'white',
    fontSize: '0.75rem',
    fontWeight: 700,
    padding: '3px 10px',
    borderRadius: 20,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    flexShrink: 0,
  },
  kriterieBegrundelse: {
    margin: 0,
    fontSize: '0.9rem',
    color: '#374151',
    lineHeight: 1.6,
  },
  treKolonner: {
    display: 'flex',
    gap: 16,
    flexWrap: 'wrap',
  },
  liste: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  listePunkt: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
    fontSize: '0.9rem',
    color: '#374151',
    lineHeight: 1.5,
  },
  listePrik: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    flexShrink: 0,
    marginTop: 5,
  },
  historikTopRad: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  historikTitel: {
    margin: 0,
    fontSize: '1.3rem',
    fontWeight: 700,
    color: '#1e3a5f',
  },
  sletKnap: {
    padding: '8px 16px',
    fontSize: '0.85rem',
    fontWeight: 600,
    color: '#b91c1c',
    backgroundColor: '#fef2f2',
    border: '1px solid #fca5a5',
    borderRadius: 8,
    cursor: 'pointer',
  },
  tomHistorik: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: '48px',
    textAlign: 'center',
    color: '#94a3b8',
  },
  historikListe: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  historikRad: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 10,
    padding: '16px 20px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
    cursor: 'pointer',
    border: '1px solid #e2e8f0',
    textAlign: 'left',
    width: '100%',
    transition: 'box-shadow 0.15s',
  },
  historikFilnavn: {
    margin: 0,
    fontWeight: 600,
    fontSize: '0.95rem',
    color: '#1e293b',
  },
  historikTid: {
    margin: '4px 0 0',
    fontSize: '0.8rem',
    color: '#94a3b8',
  },
  historikNiveauer: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    flexShrink: 0,
  },
  miniBadge: {
    color: 'white',
    fontSize: '0.7rem',
    fontWeight: 700,
    padding: '2px 7px',
    borderRadius: 20,
  },
  historikPil: {
    color: '#94a3b8',
    fontSize: '1.1rem',
    marginLeft: 4,
  },
  rubrikIntro: {
    color: '#475569',
    marginBottom: 24,
    lineHeight: 1.6,
    fontSize: '0.95rem',
  },
  rubrikListe: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  rubrikKort: {
    backgroundColor: 'white',
    borderRadius: 12,
    padding: '24px',
    boxShadow: '0 1px 3px rgba(0,0,0,0.07)',
  },
  rubrikKortHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  rubrikTitelRad: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  rubrikId: {
    backgroundColor: '#1e3a5f',
    color: 'white',
    fontSize: '0.8rem',
    fontWeight: 700,
    padding: '3px 10px',
    borderRadius: 20,
    flexShrink: 0,
  },
  rubrikNavn: {
    fontWeight: 700,
    fontSize: '1rem',
    color: '#1e293b',
  },
  rubrikVaegt: {
    fontSize: '1.3rem',
    fontWeight: 700,
    color: '#6366f1',
    flexShrink: 0,
  },
  rubrikNiveauer: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  rubrikNiveauRad: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 12,
    borderLeft: '3px solid',
    borderRadius: '0 8px 8px 0',
    padding: '12px 14px',
  },
  rubrikNiveauBadge: {
    color: 'white',
    fontSize: '0.7rem',
    fontWeight: 700,
    padding: '3px 9px',
    borderRadius: 20,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
    flexShrink: 0,
    marginTop: 1,
  },
  rubrikNiveauTekst: {
    margin: 0,
    fontSize: '0.875rem',
    color: '#374151',
    lineHeight: 1.6,
  },
};
