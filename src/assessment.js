import model from "./assessment-model.json" with { type: "json" };

function sigmoid(value) {
  return value >= 0
    ? 1 / (1 + Math.exp(-value))
    : Math.exp(value) / (1 + Math.exp(value));
}

export function assessFeatureValues(values, inputSource = "Live GitHub API") {
  const contributions = model.feature_names.map((feature, index) => {
    const observed = values[feature] ?? null;
    const used = observed ?? model.imputation_medians[index];
    const contribution =
      ((used - model.scaler_mean[index]) / model.scaler_scale[index]) *
      model.coefficients[index];

    return {
      feature,
      observed,
      used,
      imputed: observed === null,
      contribution,
    };
  });

  const logit =
    model.intercept +
    contributions.reduce((total, item) => total + item.contribution, 0);
  const probability = sigmoid(logit);

  return {
    status: "available",
    score: Math.round(probability * 1000) / 10,
    probability,
    prediction:
      probability >= model.decision_threshold ? "good" : "uncertain",
    modelVersion: model.model_version,
    inputSource,
    missingInputs: contributions
      .filter((item) => item.imputed)
      .map((item) => item.feature),
    contributions: contributions.sort(
      (a, b) => Math.abs(b.contribution) - Math.abs(a.contribution),
    ),
    limitations: model.limitations,
  };
}

