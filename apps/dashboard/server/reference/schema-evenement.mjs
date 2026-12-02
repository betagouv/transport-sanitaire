// Le dashboard valide les événements et partage le référentiel de champs typographiques du simulateur.
import { TYPOGRAPHIC_FIELDS } from '../../../simulateur-eligibilite/shared/analytics/typographic-fields.constants.ts';

const champsDeTousLesSupports = Object.values(TYPOGRAPHIC_FIELDS).flat();
export default {
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "title": "Événements simulateur v10.2.3",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "event_id",
    "simulation_id",
    "occurred_at",
    "version",
    "type"
  ],
  "properties": {
    "event_id": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "simulation_id": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "revision": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "document_revision": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "document_id": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "exposure_id": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "question_id": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "page_id": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "establishment_id": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "app_version": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "model_version": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "status": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "occurred_at": {
      "type": "string",
      "format": "date-time"
    },
    "received_at": {
      "type": "string",
      "format": "date-time"
    },
    "is_test": {
      "type": "boolean"
    },
    "can_complete": {
      "type": "boolean"
    },
    "sequence": {
      "type": "integer",
      "minimum": 1,
      "maximum": 9007199254740991
    },
    "inactivity_ms": {
      "type": "integer",
      "minimum": 1,
      "maximum": 9007199254740991
    },
    "font_size_pt": {
      "type": "number",
      "exclusiveMinimum": 0
    },
    "type": {
      "type": "string",
      "enum": [
        "simulation_started",
        "intent_selected",
        "phase_entered",
        "phase_completed",
        "phase_boundary_displayed",
        "question_exposed",
        "question_interacted",
        "question_validated",
        "question_hidden",
        "page_validated",
        "navigation_clicked",
        "result_displayed",
        "result_invalidated",
        "document_invalidated",
        "document_displayed",
        "document_print_requested",
        "document_download_requested",
        "document_download_succeeded",
        "document_generation_failed",
        "feedback_exposed",
        "feedback_clicked",
        "simulation_closed",
        "simulation_resumed",
        "button_exposed",
        "button_clicked",
        "document_typography_measured"
      ]
    },
    "version": {
      "type": "string",
      "enum": [
        "10.2.2",
        "10.2.3"
      ]
    },
    "lifecycle_version": {
      "type": "string",
      "enum": [
        "10.2.2",
        "10.2.3"
      ]
    },
    "screen": {
      "type": "string",
      "enum": [
        "P0",
        "P1",
        "P2",
        "R2",
        "P3",
        "R3"
      ]
    },
    "intent": {
      "type": "string",
      "enum": [
        "eligibilite_seule",
        "eligibilite_et_prescription"
      ]
    },
    "boundary": {
      "type": "string",
      "enum": [
        "first",
        "last"
      ]
    },
    "activity_origin": {
      "type": "string",
      "enum": [
        "user",
        "background",
        "replay"
      ]
    },
    "closure_reason": {
      "type": "string",
      "enum": [
        "inactivity",
        "new_simulation",
        "explicit_end"
      ]
    },
    "field_group": {
      "type": "string",
      "enum": [
        "medical",
        "urgency",
        "other"
      ]
    },
    "issue": {
      "type": "string",
      "enum": [
        "ISSUE_PMT",
        "ISSUE_DAP_SANS_URGENCE",
        "ISSUE_DAP_URGENCE_ATTESTEE",
        "ISSUE_S3141",
        "ISSUE_NON_ELIGIBLE",
        "ISSUE_CAISSE",
        "ISSUE_ETABLISSEMENT",
        "ISSUE_PERMISSION_PATIENT",
        "ISSUE_CONVOCATION",
        "ISSUE_DAP_ETRANGER_A_EXAMINER"
      ]
    },
    "mode": {
      "type": "string",
      "enum": [
        "TAP",
        "TPMR",
        "AMBULANCE",
        "VEHICULE_PERSONNEL",
        "TRANSPORT_COMMUN"
      ]
    },
    "support": {
      "type": "string",
      "enum": [
        "S3138g",
        "S3139h",
        "S3141",
        "AUCUN"
      ]
    },
    "reason_codes": {
      "type": "array",
      "items": {
        "type": "string",
        "pattern": "^[A-Z][A-Z0-9_]{0,95}$"
      }
    },
    "service_id": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "button_id": {
      "type": "string",
      "enum": [
        "patient_sheet_print",
        "patient_sheet_download",
        "document_print",
        "document_download"
      ]
    },
    "artifact_id": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "transport_composition": {
      "type": "string",
      "enum": [
        "terrestrial_only",
        "regular_line_only",
        "mixed",
        "unknown",
        "not_applicable"
      ]
    },
    "expected_field_ids": {
      "type": "array",
      "uniqueItems": true,
      "items": {
        "type": "string",
        "enum": champsDeTousLesSupports
      }
    },
    "field_measurements": {
      "type": "array",
      "items": {
        "type": "object",
        "additionalProperties": false,
        "required": [
          "field_id",
          "font_size_pt"
        ],
        "properties": {
          "field_id": {
            "type": "string",
            "enum": champsDeTousLesSupports
          },
          "font_size_pt": {
            "type": "number",
            "exclusiveMinimum": 0
          }
        }
      }
    }
  },
  "allOf": [
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "intent_selected"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "intent"
        ]
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "phase_entered",
              "phase_completed"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "screen"
        ]
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "phase_boundary_displayed"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "screen",
          "boundary",
          "page_id"
        ],
        "properties": {
          "screen": {
            "enum": [
              "P1",
              "P2",
              "P3"
            ]
          }
        }
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "question_exposed",
              "question_interacted",
              "question_validated",
              "question_hidden"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "question_id",
          "page_id",
          "exposure_id"
        ]
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "feedback_exposed",
              "feedback_clicked"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "exposure_id",
          "screen",
          "revision"
        ]
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "page_validated"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "page_id"
        ]
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "result_displayed"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "revision",
          "can_complete"
        ]
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "result_invalidated"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "revision"
        ]
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "document_invalidated"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "revision",
          "document_revision"
        ]
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "document_displayed",
              "document_print_requested",
              "document_download_requested",
              "document_download_succeeded"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "revision",
          "document_revision",
          "document_id"
        ]
      }
    },
    {
      "if": {
        "properties": {
          "type": {
            "enum": [
              "simulation_closed"
            ]
          }
        },
        "required": [
          "type"
        ]
      },
      "then": {
        "required": [
          "closure_reason"
        ]
      }
    },
    {
      "if": {
        "required": [
          "type"
        ],
        "properties": {
          "type": {
            "enum": [
              "button_exposed",
              "button_clicked"
            ]
          }
        }
      },
      "then": {
        "required": [
          "button_id",
          "exposure_id",
          "screen",
          "revision",
          "artifact_id"
        ],
        "properties": {
          "screen": {
            "enum": [
              "R2",
              "R3"
            ]
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "type"
        ],
        "properties": {
          "type": {
            "enum": [
              "button_clicked"
            ]
          }
        }
      },
      "then": {
        "required": [
          "activity_origin"
        ],
        "properties": {
          "activity_origin": {
            "const": "user"
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "button_id"
        ],
        "properties": {
          "button_id": {
            "const": "patient_sheet_print"
          }
        }
      },
      "then": {
        "required": [
          "screen"
        ],
        "properties": {
          "screen": {
            "const": "R2"
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "button_id"
        ],
        "properties": {
          "button_id": {
            "const": "patient_sheet_download"
          }
        }
      },
      "then": {
        "required": [
          "screen"
        ],
        "properties": {
          "screen": {
            "const": "R2"
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "button_id"
        ],
        "properties": {
          "button_id": {
            "const": "document_print"
          }
        }
      },
      "then": {
        "required": [
          "screen",
          "document_revision",
          "document_id"
        ],
        "properties": {
          "screen": {
            "const": "R3"
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "button_id"
        ],
        "properties": {
          "button_id": {
            "const": "document_download"
          }
        }
      },
      "then": {
        "required": [
          "screen",
          "document_revision",
          "document_id"
        ],
        "properties": {
          "screen": {
            "const": "R3"
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "type"
        ],
        "properties": {
          "type": {
            "enum": [
              "document_typography_measured"
            ]
          }
        }
      },
      "then": {
        "required": [
          "revision",
          "document_revision",
          "document_id",
          "support",
          "expected_field_ids",
          "field_measurements"
        ],
        "properties": {
          "support": {
            "enum": [
              "S3138g",
              "S3139h",
              "S3141"
            ]
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "type",
          "support"
        ],
        "properties": {
          "type": {
            "const": "document_typography_measured"
          },
          "support": {
            "const": "S3138g"
          }
        }
      },
      "then": {
        "properties": {
          "expected_field_ids": {
            "items": {
              "enum": TYPOGRAPHIC_FIELDS.S3138g
            }
          },
          "field_measurements": {
            "items": {
              "properties": {
                "field_id": {
                  "enum": TYPOGRAPHIC_FIELDS.S3138g
                }
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "type",
          "support"
        ],
        "properties": {
          "type": {
            "const": "document_typography_measured"
          },
          "support": {
            "const": "S3139h"
          }
        }
      },
      "then": {
        "properties": {
          "expected_field_ids": {
            "items": {
              "enum": TYPOGRAPHIC_FIELDS.S3139h
            }
          },
          "field_measurements": {
            "items": {
              "properties": {
                "field_id": {
                  "enum": TYPOGRAPHIC_FIELDS.S3139h
                }
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "type",
          "support"
        ],
        "properties": {
          "type": {
            "const": "document_typography_measured"
          },
          "support": {
            "const": "S3141"
          }
        }
      },
      "then": {
        "properties": {
          "expected_field_ids": {
            "items": {
              "enum": TYPOGRAPHIC_FIELDS.S3141
            }
          },
          "field_measurements": {
            "items": {
              "properties": {
                "field_id": {
                  "enum": TYPOGRAPHIC_FIELDS.S3141
                }
              }
            }
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "service_id"
        ]
      },
      "then": {
        "required": [
          "establishment_id"
        ]
      }
    },
    {
      "if": {
        "required": [
          "type"
        ],
        "properties": {
          "type": {
            "enum": [
              "result_displayed"
            ]
          }
        }
      },
      "then": {
        "required": [
          "issue",
          "support",
          "transport_composition"
        ]
      }
    },
    {
      "if": {
        "required": [
          "type"
        ],
        "properties": {
          "type": {
            "enum": [
              "document_displayed"
            ]
          }
        }
      },
      "then": {
        "required": [
          "support",
          "transport_composition"
        ],
        "properties": {
          "support": {
            "enum": [
              "S3138g",
              "S3139h",
              "S3141"
            ]
          }
        }
      }
    },
    {
      "if": {
        "required": [
          "transport_composition"
        ],
        "properties": {
          "transport_composition": {
            "enum": [
              "mixed",
              "terrestrial_only"
            ]
          }
        }
      },
      "then": {
        "required": [
          "mode"
        ]
      }
    },
    {
      "if": {
        "required": [
          "transport_composition"
        ],
        "properties": {
          "transport_composition": {
            "enum": [
              "regular_line_only",
              "not_applicable"
            ]
          }
        }
      },
      "then": {
        "not": {
          "required": [
            "mode"
          ]
        }
      }
    }
  ]
};
