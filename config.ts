export const site = {
  name: '집값대결',
  SITE_URL: 'https://jipgapduel.braindak.com',
  indexLevel: 2 as 1 | 2 | 3 | 4,
  launchDate: '2026-12-01',
  ga4Id: 'G-90BDDWCPB6',
  searchConsoleVerification: '',
  naverSiteVerification: '',
  contactEmail: 'kdevwork2025@gmail.com',
  privacyEffectiveDate: '2026-12-01',
  ads: {
    enabled: false,
    adsenseClientId: '',
    slots: {
      resultBottom: '',
      landingBottom: '',
    },
  },
} as const;

export const secrets = {
  dataGoKrKey: '',
  vworldKey: '',
} as const;
