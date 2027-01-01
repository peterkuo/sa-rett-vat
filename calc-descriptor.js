'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "sa-rett-vat",
  "revision": "1.0.0",
  "mode": "production",
  "templates": [
    "A",
    "B"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "SA",
    "jurisdiction": "SA-National",
    "taxYear": "2025-2026",
    "effectiveFrom": "2025-04-09",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "ZATCA (Zakat, Tax and Customs Authority)",
    "officialUrl": "https://zatca.gov.sa/en/RulesRegulations/Taxes/Pages/RETT.aspx",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Riyadh",
    "sources": [
      "ZATCA Real Estate Transaction Tax (RETT Law, Royal Decree M/84 — 5% rate, Royal Order A/84 state-borne Saudi citizen first home exemption up to SAR 1,000,000)",
      "ZATCA Value Added Tax (VAT Law — 15% standard rate, 0% zero-rated supplies, SAR 375,000 mandatory registration threshold)"
    ],
    "exclusions": [
      "Excludes ZATCA Phase 2 Fatoora XML/TLV cryptographic signing",
      "Excludes statutory RETT exemptions beyond Saudi citizen first-home relief up to SAR 1,000,000"
    ],
    "assumptions": [
      "All monetary values are calculated in integer halalas (1 SAR = 100 halalas) with HALF_UP rounding",
      "Real estate transfers subject to 5% RETT are exempt from 15% VAT; brokerage commissions and taxable invoices carry 15% VAT"
    ]
  },
  "ruleSets": [
    {
      "id": "sa-2025-2026",
      "from": "2025-04-09",
      "toExclusive": "2027-01-01",
      "paramsRef": "sa2026"
    }
  ],
  "format": {
    "currency": "SAR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "rett",
        "vat"
      ],
      "default": "rett",
      "privacy": "public",
      "required": true
    },
    {
      "id": "amount",
      "type": "money",
      "min": "0",
      "max": "100000000000",
      "default": "1500000.00",
      "privacy": "public",
      "required": true
    },
    {
      "id": "direction",
      "type": "enum",
      "options": [
        "excl",
        "incl"
      ],
      "default": "excl",
      "privacy": "public",
      "required": true
    },
    {
      "id": "firstHome",
      "type": "boolean",
      "default": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "vatRate",
      "type": "enum",
      "options": [
        "15",
        "0"
      ],
      "default": "15",
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "rett-std-1m",
      "kind": "synthetic",
      "values": {
        "mode": "rett",
        "amount": "1000000.00",
        "direction": "excl",
        "firstHome": false,
        "vatRate": "15"
      }
    },
    {
      "id": "rett-fh-1-5m",
      "kind": "synthetic",
      "values": {
        "mode": "rett",
        "amount": "1500000.00",
        "direction": "excl",
        "firstHome": true,
        "vatRate": "15"
      }
    },
    {
      "id": "vat-15-10k",
      "kind": "synthetic",
      "values": {
        "mode": "vat",
        "amount": "10000.00",
        "direction": "excl",
        "firstHome": false,
        "vatRate": "15"
      }
    }
  ],
  "params": {
    "sa2026": {
      "maxHalalas": "100000000000",
      "firstHomeCapHalalas": "100000000",
      "rettRatePct": "5",
      "rettGrossDiv": "105",
      "vatRates": {
        "0": {
          "pct": "0",
          "grossDiv": "100"
        },
        "15": {
          "pct": "15",
          "grossDiv": "115"
        }
      },
      "vatThresholdHalalas": "37500000"
    }
  },
  "nodes": [
    {
      "id": "checkedAmount",
      "op": "round.clamp",
      "args": [
        "$in.amount"
      ],
      "hardMin": {
        "int": "0"
      },
      "hardMax": "$p.maxHalalas"
    },
    {
      "id": "isIncl",
      "op": "logic.eq",
      "args": [
        "$in.direction",
        {
          "literal": "incl"
        }
      ]
    },
    {
      "id": "rettExclCap",
      "op": "math.min",
      "args": [
        "$n.checkedAmount",
        "$p.firstHomeCapHalalas"
      ]
    },
    {
      "id": "rettExclExempt",
      "op": "logic.if",
      "args": [
        "$in.firstHome",
        "$n.rettExclCap",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rettExclTaxable",
      "op": "math.sub",
      "args": [
        "$n.checkedAmount",
        "$n.rettExclExempt"
      ]
    },
    {
      "id": "rettExclTotalTaxRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$p.rettRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rettExclStateBorne",
      "op": "math.mulDivRound",
      "args": [
        "$n.rettExclExempt",
        "$p.rettRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rettExclTax",
      "op": "math.sub",
      "args": [
        "$n.rettExclTotalTaxRaw",
        "$n.rettExclStateBorne"
      ]
    },
    {
      "id": "rettExclTotal",
      "op": "math.add",
      "args": [
        "$n.checkedAmount",
        "$n.rettExclTax"
      ]
    },
    {
      "id": "rettInclStdPrice",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        {
          "int": "100"
        },
        "$p.rettGrossDiv"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rettInclAboveCap",
      "op": "logic.gt",
      "args": [
        "$n.checkedAmount",
        "$p.firstHomeCapHalalas"
      ]
    },
    {
      "id": "rettInclExcessRaw",
      "op": "math.sub",
      "args": [
        "$n.checkedAmount",
        "$p.firstHomeCapHalalas"
      ]
    },
    {
      "id": "rettInclExcessPos",
      "op": "math.max",
      "args": [
        "$n.rettInclExcessRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rettInclExcessBase",
      "op": "math.mulDivRound",
      "args": [
        "$n.rettInclExcessPos",
        {
          "int": "100"
        },
        "$p.rettGrossDiv"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rettInclFhPriceAbove",
      "op": "math.add",
      "args": [
        "$p.firstHomeCapHalalas",
        "$n.rettInclExcessBase"
      ]
    },
    {
      "id": "rettInclFhPrice",
      "op": "logic.if",
      "args": [
        "$n.rettInclAboveCap",
        "$n.rettInclFhPriceAbove",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "rettInclPrice",
      "op": "logic.if",
      "args": [
        "$in.firstHome",
        "$n.rettInclFhPrice",
        "$n.rettInclStdPrice"
      ]
    },
    {
      "id": "rettInclExemptCap",
      "op": "math.min",
      "args": [
        "$n.rettInclPrice",
        "$p.firstHomeCapHalalas"
      ]
    },
    {
      "id": "rettInclExempt",
      "op": "logic.if",
      "args": [
        "$in.firstHome",
        "$n.rettInclExemptCap",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "rettInclTaxable",
      "op": "math.sub",
      "args": [
        "$n.rettInclPrice",
        "$n.rettInclExempt"
      ]
    },
    {
      "id": "rettInclTax",
      "op": "math.sub",
      "args": [
        "$n.checkedAmount",
        "$n.rettInclPrice"
      ]
    },
    {
      "id": "propertyPrice",
      "op": "logic.if",
      "args": [
        "$n.isIncl",
        "$n.rettInclPrice",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "exemptPortion",
      "op": "logic.if",
      "args": [
        "$n.isIncl",
        "$n.rettInclExempt",
        "$n.rettExclExempt"
      ]
    },
    {
      "id": "taxableBase",
      "op": "logic.if",
      "args": [
        "$n.isIncl",
        "$n.rettInclTaxable",
        "$n.rettExclTaxable"
      ]
    },
    {
      "id": "rett",
      "op": "logic.if",
      "args": [
        "$n.isIncl",
        "$n.rettInclTax",
        "$n.rettExclTax"
      ]
    },
    {
      "id": "rettTotal",
      "op": "logic.if",
      "args": [
        "$n.isIncl",
        "$n.checkedAmount",
        "$n.rettExclTotal"
      ]
    },
    {
      "id": "standardRettAtPrice",
      "op": "math.mulDivRound",
      "args": [
        "$n.propertyPrice",
        "$p.rettRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "stateBorneRettAtPrice",
      "op": "math.mulDivRound",
      "args": [
        "$n.exemptPortion",
        "$p.rettRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "rettExcessOverCapRaw",
      "op": "math.sub",
      "args": [
        "$n.propertyPrice",
        "$p.firstHomeCapHalalas"
      ]
    },
    {
      "id": "rettExcessOverCap",
      "op": "math.max",
      "args": [
        "$n.rettExcessOverCapRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "exemptRettAtPrice",
      "op": "math.mulDivRound",
      "args": [
        "$n.rettExcessOverCap",
        "$p.rettRatePct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "firstHomeSavingsRaw",
      "op": "math.sub",
      "args": [
        "$n.standardRettAtPrice",
        "$n.exemptRettAtPrice"
      ]
    },
    {
      "id": "firstHomeSavings",
      "op": "math.max",
      "args": [
        "$n.firstHomeSavingsRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "aboveFirstHomeCap",
      "op": "logic.gt",
      "args": [
        "$n.propertyPrice",
        "$p.firstHomeCapHalalas"
      ]
    },
    {
      "id": "vatPctNum",
      "op": "lookup.exact",
      "args": [
        "$p.vatRates",
        "$in.vatRate"
      ],
      "field": "pct"
    },
    {
      "id": "vatGrossDiv",
      "op": "lookup.exact",
      "args": [
        "$p.vatRates",
        "$in.vatRate"
      ],
      "field": "grossDiv"
    },
    {
      "id": "vatPreTaxFromIncl",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        {
          "int": "100"
        },
        "$n.vatGrossDiv"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "vatPreTax",
      "op": "logic.if",
      "args": [
        "$n.isIncl",
        "$n.vatPreTaxFromIncl",
        "$n.checkedAmount"
      ]
    },
    {
      "id": "vatFromExcl",
      "op": "math.mulDivRound",
      "args": [
        "$n.checkedAmount",
        "$n.vatPctNum",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "vatFromIncl",
      "op": "math.sub",
      "args": [
        "$n.checkedAmount",
        "$n.vatPreTaxFromIncl"
      ]
    },
    {
      "id": "vatTax",
      "op": "logic.if",
      "args": [
        "$n.isIncl",
        "$n.vatFromIncl",
        "$n.vatFromExcl"
      ]
    },
    {
      "id": "vatTotalFromExcl",
      "op": "math.add",
      "args": [
        "$n.vatPreTax",
        "$n.vatTax"
      ]
    },
    {
      "id": "vatTotal",
      "op": "logic.if",
      "args": [
        "$n.isIncl",
        "$n.checkedAmount",
        "$n.vatTotalFromExcl"
      ]
    },
    {
      "id": "exceedsVatThreshold",
      "op": "logic.gte",
      "args": [
        "$n.vatPreTax",
        "$p.vatThresholdHalalas"
      ]
    }
  ],
  "outputs": [
    {
      "id": "propertyPrice",
      "ref": "$n.propertyPrice",
      "type": "money"
    },
    {
      "id": "exemptPortion",
      "ref": "$n.exemptPortion",
      "type": "money"
    },
    {
      "id": "taxableBase",
      "ref": "$n.taxableBase",
      "type": "money"
    },
    {
      "id": "stateBorneRett",
      "ref": "$n.stateBorneRettAtPrice",
      "type": "money"
    },
    {
      "id": "rett",
      "ref": "$n.rett",
      "type": "money"
    },
    {
      "id": "rettTotal",
      "ref": "$n.rettTotal",
      "type": "money"
    },
    {
      "id": "standardRettAtPrice",
      "ref": "$n.standardRettAtPrice",
      "type": "money"
    },
    {
      "id": "exemptRettAtPrice",
      "ref": "$n.exemptRettAtPrice",
      "type": "money"
    },
    {
      "id": "firstHomeSavings",
      "ref": "$n.firstHomeSavings",
      "type": "money"
    },
    {
      "id": "aboveFirstHomeCap",
      "ref": "$n.aboveFirstHomeCap",
      "type": "boolean"
    },
    {
      "id": "vatPreTax",
      "ref": "$n.vatPreTax",
      "type": "money"
    },
    {
      "id": "vatTax",
      "ref": "$n.vatTax",
      "type": "money"
    },
    {
      "id": "vatTotal",
      "ref": "$n.vatTotal",
      "type": "money"
    },
    {
      "id": "exceedsVatThreshold",
      "ref": "$n.exceedsVatThreshold",
      "type": "boolean"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "rettTotal",
          "vatTotal"
        ]
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "input",
      "result",
      "detail"
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "allowlist",
    "shareFields": [
      "mode",
      "amount",
      "direction",
      "firstHome",
      "vatRate"
    ],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "SA-RETT-STD-1M",
      "SA-RETT-FH-850K",
      "SA-RETT-FH-1-4M",
      "SA-RETT-INCL-1-575M",
      "SA-RETT-FH-INCL-1-525M",
      "SA-VAT-EXCL-15-10K",
      "SA-VAT-INCL-15-11-5K",
      "SA-VAT-ZERO-5K"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
