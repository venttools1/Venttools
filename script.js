const $=id=>document.getElementById(id);function showPage(id){
 const page=$(id)||$("home")||document.querySelector(".page");
 if(!page)return;
 document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
 page.classList.add("active");


 if(history.replaceState)history.replaceState(null,"",id==="home"?"#home":`#${id}`);
 if(window.venttoolsConsent&&window.venttoolsConsent.analytics)sendVentToolsPageView();
 window.scrollTo({top:0,behavior:"smooth"});
}

// VentTools install-to-home-screen support.
let deferredInstallPrompt=null;
const installBtn=document.getElementById('installVentToolsBtn');
const installModal=document.getElementById('installHelpModal');
const installHelpText=document.getElementById('installHelpText');

function isIOSDevice(){
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}
function isStandaloneMode(){
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone===true;
}
function closeInstallModal(){
  if(installModal) installModal.hidden=true;
}

window.addEventListener('beforeinstallprompt',(event)=>{
  event.preventDefault();
  deferredInstallPrompt=event;
  if(installBtn && !isStandaloneMode()) installBtn.hidden=false;
});

window.addEventListener('appinstalled',()=>{
  deferredInstallPrompt=null;
  if(installBtn) installBtn.hidden=true;
});

if(installBtn){
  if(!isStandaloneMode()) installBtn.hidden=false;
  installBtn.addEventListener('click',async()=>{
    if(deferredInstallPrompt){
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt=null;
      installBtn.hidden=true;
      return;
    }
    if(isIOSDevice()){
      installHelpText.textContent='In Safari, tap the Share button, then choose “Add to Home Screen”.';
    }else{
      installHelpText.textContent='Open your browser menu and choose “Install app” or “Add to Home screen”.';
    }
    installModal.hidden=false;
  });
}
document.getElementById('closeInstallHelp')?.addEventListener('click',closeInstallModal);
document.getElementById('installHelpOkay')?.addEventListener('click',closeInstallModal);
installModal?.addEventListener('click',(event)=>{if(event.target===installModal)closeInstallModal()});

if('serviceWorker' in navigator){
  window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
}


const VT_GA_ID=window.VENTTOOLS_GA_ID||"G-KWBWNN0WCB";
let vtAnalyticsLoaded=false;

function loadVentToolsAnalytics(){
  if(vtAnalyticsLoaded || !VT_GA_ID) return;
  vtAnalyticsLoaded=true;
  window.dataLayer=window.dataLayer||[];
  window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
  window.gtag("consent","default",{
    analytics_storage:"granted",
    ad_storage:"denied",
    ad_user_data:"denied",
    ad_personalization:"denied"
  });
  window.gtag("js",new Date());
  window.gtag("config",VT_GA_ID,{
    anonymize_ip:true,
    send_page_view:false
  });
  const tag=document.createElement("script");
  tag.async=true;
  tag.src=`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(VT_GA_ID)}`;
  document.head.appendChild(tag);
  sendVentToolsPageView();
}

function sendVentToolsPageView(){
 if(!vtAnalyticsLoaded || typeof window.gtag!=="function") return;
 window.gtag("event","page_view",{
    page_title:document.title,
    page_location:location.href,
    page_path:`${location.pathname}${location.search}`
  });
}

function disableVentToolsAnalytics(){
  if(typeof window.gtag==="function"){
    window.gtag("consent","update",{analytics_storage:"denied"});
  }
}

const VT_CONSENT_KEY="venttools-consent-v1";
function getCookieConsent(){
  try{return JSON.parse(localStorage.getItem(VT_CONSENT_KEY)||"null")}catch(e){return null}
}
function applyCookieConsent(consent){
  window.venttoolsConsent={essential:true,analytics:!!(consent&&consent.analytics)};
  if(window.venttoolsConsent.analytics){
    loadVentToolsAnalytics();
    if(typeof window.gtag==="function"){
      window.gtag("consent","update",{analytics_storage:"granted"});
    }
  }else{
    disableVentToolsAnalytics();
  }
  document.dispatchEvent(new CustomEvent("venttools:consent",{detail:window.venttoolsConsent}));
}
function saveCookieConsent(analytics){
  const consent={essential:true,analytics:!!analytics,updated:new Date().toISOString()};
  localStorage.setItem(VT_CONSENT_KEY,JSON.stringify(consent));
  applyCookieConsent(consent);
  const banner=$("cookieBanner");if(banner)banner.hidden=true;
  closeCookiePreferences();
}
function openCookiePreferences(){
  const consent=getCookieConsent();
  const toggle=$("analyticsConsentToggle");
  if(toggle)toggle.checked=!!(consent&&consent.analytics);
  const modal=$("cookieModal");if(modal)modal.hidden=false;
}
function closeCookiePreferences(){
  const modal=$("cookieModal");if(modal)modal.hidden=true;
}
function saveCookiePreferences(){
  const toggle=$("analyticsConsentToggle");
  saveCookieConsent(!!(toggle&&toggle.checked));
}
function initialiseVentToolsSite(){
  const consent=getCookieConsent();
  applyCookieConsent(consent||{analytics:false});
  const banner=$("cookieBanner");
  if(banner)banner.hidden=!!consent;
  if(document.body?.dataset?.page){
    document.querySelector(".page")?.classList.add("active");
    return;
  }
  const requested=(location.hash||"#home").slice(1);
  const allowed=["home","offset","ductulator","ductwrap","contact","about","privacy","cookies","terms","disclaimer"];
  showPage(allowed.includes(requested)?requested:"home");
}
window.addEventListener("DOMContentLoaded",initialiseVentToolsSite);
