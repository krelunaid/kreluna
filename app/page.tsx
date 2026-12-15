"use client";

import Intro, {Wordmark} from "./prisma/intro";
import UpcomingProjects from "./upcoming-projects";
import CityBeamHome from "./citybeam/citybeam-home";
import { products } from "./marketplace-data";

const visibleProducts = products.filter((product) =>
  ["velvet-table", "citybeam"].includes(product.slug),
);


const homeSiteUrl = "https://www.kreluna.it";
const homeStructuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${homeSiteUrl}/#organization`,
      name: "Kreluna",
      alternateName: "Kreluna Ecosystem",
      taxID: "02114130475",
      identifier: { "@type": "PropertyValue", propertyID: "REA", value: "PT-622714" },
      url: `${homeSiteUrl}/`,
      logo: { "@type": "ImageObject", url: `${homeSiteUrl}/kreluna-logo.png`, width: 128, height: 128 },
    },
    {
      "@type": "WebSite",
      "@id": `${homeSiteUrl}/#website`,
      url: `${homeSiteUrl}/`,
      name: "Kreluna",
      publisher: { "@id": `${homeSiteUrl}/#organization` },
      inLanguage: ["it-IT", "en-GB", "fr-FR", "es-ES", "de-DE"],
    },
    {
      "@type": "WebPage",
      "@id": `${homeSiteUrl}/#webpage`,
      url: `${homeSiteUrl}/`,
      name: "Kreluna | Software, automazione e progetti digitali",
      isPartOf: { "@id": `${homeSiteUrl}/#website` },
      about: { "@id": `${homeSiteUrl}/#organization` },
      inLanguage: "it-IT",
    },
    {
      "@type": "FAQPage",
      "@id": `${homeSiteUrl}/#faq`,
      mainEntity: [{
        "@type": "Question",
        name: "Che cos’è Kreluna?",
        acceptedAnswer: { "@type": "Answer", text: "Kreluna è un ecosistema digitale italiano dedicato ad AI, automazione ed esperienze digitali." },
      }],
    },
  ],
};

const principles = [
  ["01", "Una visione comune", "Ogni prodotto nasce per risolvere un problema reale e condivide la stessa cura Kreluna."],
  ["02", "Identità propria", "Ogni progetto può avere colori, voce e movimento propri senza perdere la firma della casa madre."],
  ["03", "Crescita naturale", "Un nuovo progetto si aggiunge all'ecosistema senza dover ripensare ogni volta l'intero sito."],
];

export default function Home() {
  return (
    <div id="top" className="prisma">
      <script id="kreluna-structured-data" type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeStructuredData) }} />
      <Intro>
      <CityBeamHome />

      <section className="statement section-shell" id="vision">
        <h2 className="statement-line reveal">
          <span>Un partner tecnologico.</span>
          <strong>Più chiarezza, meno complessità.</strong>
        </h2>
        <p className="reveal">
          Partiamo da un bisogno reale, definiamo cosa deve funzionare e costruiamo
          soltanto ciò che serve. Ogni progetto resta comprensibile, verificabile e umano.
        </p>
      </section>

      <section className="software-bridge section-shell reveal" aria-labelledby="software-bridge-title">
        <div className="software-bridge-copy">
          <div className="eyebrow"><i /> Kreluna Software</div>
          <h2 id="software-bridge-title">Un sito, un’app o un software<br /><em>costruito intorno al tuo lavoro.</em></h2>
          <p>
            Per attività, professionisti e imprese realizziamo siti web, e-commerce, app e
            gestionali su misura. Servizi, prezzi di partenza, demo e metodo sono raccolti
            nel sito Kreluna Software.
          </p>
          <p className="software-bridge-proof">
            <strong>Una prova concreta:</strong> il sito che stai visitando è un progetto interno
            reale, progettato e sviluppato da Kreluna Software.{' '}
            <a href="https://software.kreluna.it/montecatini-terme/siti-web/">
              Scopri come realizziamo siti web a Montecatini Terme
            </a>
          </p>
          <div className="software-bridge-actions">
            <a className="button button-primary" href="https://software.kreluna.it/">Scopri Kreluna Software</a>
            <a className="button button-secondary" href="https://software.kreluna.it/check-sito/">Controlla gratis il tuo sito</a>
          </div>
        </div>
        <div className="software-bridge-services" aria-label="Servizi Kreluna Software">
          <a href="https://software.kreluna.it/montecatini-terme/siti-web/"><span>01</span><strong>Siti web a Montecatini Terme</strong><small>Identità, contenuti, contatti e vendita online.</small></a>
          <a href="https://software.kreluna.it/servizi/sviluppo-app/"><span>02</span><strong>App iOS, Android e web</strong><small>Prenotazioni, servizi e percorsi digitali.</small></a>
          <a href="https://software.kreluna.it/servizi/software-su-misura/"><span>03</span><strong>Software su misura</strong><small>Processi, ruoli e dati riuniti in uno strumento chiaro.</small></a>
        </div>
      </section>

      <UpcomingProjects />

      <section className="editorial-home section-shell" id="come-lavoriamo">
        <div className="section-heading reveal">
          <div>
            <div className="eyebrow"><i /> Dal problema al progetto</div>
            <h2>Tecnologia applicata<br />al <em>lavoro reale.</em></h2>
          </div>
          <p>
            Kreluna parte da un processo osservabile, dalle informazioni autorizzate e da una
            persona responsabile del risultato. Le applicazioni qui descritte sono casi d’uso da
            valutare: disponibilità e integrazioni vengono confermate solo sul perimetro concreto.
          </p>
        </div>
        <div className="editorial-home-grid">
          <article className="editorial-home-card reveal">
            <span>AI · Aziende</span>
            <h3>Conoscenza e attività operative</h3>
            <p>
              Ricerca su procedure approvate, preparazione di brief, classificazione di documenti
              e supporto alle richieste interne. Fonti, permessi ed escalation devono essere
              definiti prima di collegare CRM, ERP, posta o archivi.
            </p>
            <a href="/intelligenza-artificiale-aziende">AI per aziende</a>
          </article>
          <article className="editorial-home-card reveal">
            <span>AI · Professionisti</span>
            <h3>Pratiche, fascicoli e approvazioni</h3>
            <p>
              Documenti, email e scadenze possono essere preparati in un flusso più leggibile.
              Pareri, atti, comunicazioni e decisioni restano al professionista, con separazione
              tra clienti e fonti verificabili.
            </p>
            <a href="/ai-studi-professionali">AI per studi professionali</a>
          </article>
          <article className="editorial-home-card reveal">
            <span>Workflow</span>
            <h3>Automazione con gestione delle eccezioni</h3>
            <p>
              Un’automazione utile coordina ingresso, regole, responsabilità e casi fuori
              standard. Prima del pilota vengono definiti baseline, arresto sicuro, approvazioni
              e costo di gestione, non soltanto il tempo che si spera di risparmiare.
            </p>
            <a href="/automazione-processi-aziendali">Automazione dei processi</a>
          </article>
        </div>
      </section>

      <section className="editorial-method section-shell">
        <div className="section-heading reveal">
          <div>
            <div className="eyebrow"><i /> Un percorso verificabile</div>
            <h2>Prima il perimetro.<br /><em>Poi la tecnologia.</em></h2>
          </div>
          <p>
            Il metodo evita promesse astratte: un progetto procede solo quando obiettivo, dati,
            responsabilità e criteri di accettazione sono abbastanza chiari da poter essere testati.
          </p>
        </div>
        <ol className="home-steps">
          <li className="reveal"><span>01</span><div><h3>Descrivere il lavoro</h3><p>Ingresso, persone, sistemi, attese, eccezioni e risultato atteso vengono messi sulla stessa mappa.</p></div></li>
          <li className="reveal"><span>02</span><div><h3>Definire i confini</h3><p>Fonti consentite, azioni vietate, permessi, approvazioni e condizioni di arresto diventano espliciti.</p></div></li>
          <li className="reveal"><span>03</span><div><h3>Provare su scala ridotta</h3><p>Il pilota usa dati sintetici, minimizzati o autorizzati e criteri stabiliti prima della prova.</p></div></li>
          <li className="reveal"><span>04</span><div><h3>Misurare e decidere</h3><p>Tempo, qualità, rilavorazioni ed eccezioni vengono confrontati con la situazione iniziale.</p></div></li>
        </ol>
      </section>

      <section className="editorial-trust section-shell">
        <div className="trust-panel reveal">
          <div>
            <div className="eyebrow"><i /> Dati, AI Act e GDPR</div>
            <h2>Controllo umano non è una frase decorativa.</h2>
            <p>
              Significa assegnare una persona al risultato, limitare gli accessi, mostrare le
              fonti quando servono e impedire al sistema di eseguire azioni importanti senza il
              passaggio previsto. Fornitore, conservazione, subprocessori e trasferimenti devono
              essere valutati sulla configurazione effettiva.
            </p>
            <p>
              AI Act e GDPR dipendono da ruolo, dati e utilizzo concreto. Kreluna non dichiara una
              conformità automatica e non sostituisce la valutazione di professionisti legali,
              privacy o di sicurezza.
            </p>
            <div className="trust-links">
              <a href="https://eur-lex.europa.eu/eli/reg/2024/1689/oj?locale=it">AI Act — testo ufficiale</a>
              <a href="https://www.edpb.europa.eu/sme/be-compliant/be-compliant_en">EDPB — guida per PMI</a>
              <a href="https://www.nist.gov/itl/ai-risk-management-framework">NIST AI RMF</a>
            </div>
          </div>
          <div className="home-faq">
            <h3>Domande frequenti</h3>
            <details><summary>Che cos’è Kreluna?</summary><p>Kreluna è un ecosistema digitale italiano dedicato ad AI, automazione ed esperienze digitali.</p></details>
            <details><summary>I prodotti sono già acquistabili?</summary><p>Non viene dichiarata una disponibilità generale. Accesso, funzioni, integrazioni e condizioni vengono confermati per ogni richiesta.</p></details>
            <details><summary>Kreluna sostituisce software o professionisti?</summary><p>No in modo automatico. Il ruolo proposto è preparare e collegare il lavoro mantenendo sistemi ufficiali, responsabilità e approvazioni sotto controllo umano.</p></details>
            <details><summary>Posso inviare documenti per una valutazione?</summary><p>Nel primo contatto no: descrivi il contesto senza allegare dati personali, credenziali o documenti riservati. Un eventuale campione viene concordato dopo aver definito il perimetro.</p></details>
          </div>
        </div>
      </section>

      <section className="resources-home section-shell reveal">
        <div>
          <div className="eyebrow"><i /> Kreluna Risorse</div>
          <h2>Guide per decidere prima di acquistare.</h2>
          <p>
            Protezione dei dati riservati, scelta del primo processo da automatizzare e valutazione
            degli strumenti digitali: contenuti pratici con fonti istituzionali.
          </p>
        </div>
        <a className="button button-secondary" href="/risorse">Esplora le guide</a>
      </section>

      <section className="principles section-shell">
        <div className="section-heading compact reveal">
          <div>
            <div className="eyebrow"><i /> Il modo Kreluna</div>
            <h2>Una firma che<br />{" "}<em>si riconosce.</em></h2>
          </div>
        </div>
        <div className="principles-grid">
          {principles.map(([number, title, text]) => (
            <article className="principle reveal" key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="closing section-shell reveal">
        <div className="pr-finale" aria-hidden="true" />
        <div className="eyebrow"><i /> Kreluna</div>
        <h2>Questo è solo<br />{" "}<em>l’inizio.</em></h2>
        <p>Scopri ciò che stiamo costruendo e segui l’evoluzione dell’ecosistema.</p>
        <a className="button button-primary" href="/contatti">Parliamone</a>
      </section>
      </Intro>

      <footer>
        <div className="footer-main">
          <div className="footer-brand">
            <Wordmark/>
            <p>Tecnologia utile. Progetti che prendono forma.</p>
          </div>
          <div className="footer-column">
            <p className="footer-heading">Progetti</p>
            <a href="/progetti">Tutti i progetti</a>
            {visibleProducts.map((product) => <a key={product.slug} href={product.href}>{product.name}</a>)}
          </div>
          <div className="footer-column">
            <p className="footer-heading">Kreluna</p>
            <a href="https://software.kreluna.it/">Kreluna Software · siti, app e software su misura</a>
            <a href="/azienda">Azienda</a>
            <a href="/risorse">Risorse</a>
            <a href="/contatti">Contatti</a>
            <a href="/en" hrefLang="en" lang="en">English</a>
            <a href="/fr" hrefLang="fr" lang="fr">Français</a>
            <a href="/es" hrefLang="es" lang="es">Español</a>
            <a href="/de" hrefLang="de" lang="de">Deutsch</a>
          </div>
          <div className="footer-column">
            <p className="footer-heading">Legale</p>
            <a href="/privacy">Privacy</a>
            <a href="/termini">Termini</a>
            <a href="/cookie">Cookie</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Kreluna</span>
          <span>P. IVA 02114130475 · REA PT-622714</span>
        </div>
      </footer>

    </div>
  );
}
