Full spec of a Feature
GET	https://app.pendo.io/api/s/:subid/feature/:featureid
jq { feature_name: .name , rules: .elementPathRules[] }