export const CLIENT_TYPES = {
  individual: "Фізична особа",
  sole_proprietor: "ФОП",
  legal_entity: "Юридична особа",
};

export const CLIENT_TYPE_OPTIONS = Object.entries(CLIENT_TYPES).map(([value, label]) => ({ value, label }));

export function clientTaxCodeLabel(clientType) {
  return clientType === "legal_entity" ? "Код ЄДРПОУ" : "РНОКПП";
}

export function clientTaxCodeLength(clientType) {
  return clientType === "legal_entity" ? 8 : 10;
}
