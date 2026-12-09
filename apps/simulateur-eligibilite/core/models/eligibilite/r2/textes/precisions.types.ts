export type NonProuve = undefined;

export type Contexte = {
  kind: string;
  duration?: "temporary" | "permanent";
  place?: "same-site";
  extra?: string;
  device?: string;
};

export type Precisions = {
  hospitalisation?: string;
  atmp?: "ATMP";
  lineType?: "avion" | "bateau" | "both";
  camspType?: "CAMSP" | "CMPP";
  careFamily?: number;
  aldRecognized?: boolean;
  aldRelated?: boolean;
  dialysisType?: "non-hemodialyse";
  deviceCategory?: "hors-categories";
  repeatedTripsPlanned?: boolean;
  eventFinalityClarified?: boolean;
  transportExclusionRule?: {
    reference: string;
    version: string;
    conditionsVerified: true;
  };
  article80Context?: Contexte;
  permissionContext?: Contexte;
  convocationContext?: Contexte;
};
