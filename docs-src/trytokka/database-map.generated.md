```mermaid
flowchart LR
  U(("auth.users"))
  spend["Spend & sync · 10<br/><code>billing_imports<br/>budget_group_tags<br/>budget_groups<br/>connections<br/>model_price_changes<br/>model_pricing<br/>provider_health_alerts<br/>slack_connections<br/>unknown_model_pricing_alerts<br/>usage_snapshots</code>"]
  class spend blue
  spend -.->|owned by| U
  spend -->|scoped to workspace| team
  billing["Billing · 5<br/><code>billing_disputes<br/>billing_payments<br/>refund_requests<br/>user_plans<br/>workspace_plan_history</code>"]
  class billing amber
  billing -.->|owned by| U
  billing -->|scoped to workspace| team
  alerts["Alerts & notifications · 9<br/><code>admin_alert_throttle<br/>alert_configs<br/>email_delivery_claims<br/>email_delivery_events<br/>notifications<br/>processed_webhook_events<br/>push_subscriptions<br/>trialed_email_hashes<br/>user_email_preferences</code>"]
  class alerts rose
  alerts -.->|owned by| U
  team["Workspaces & access · 6<br/><code>api_keys<br/>user_locale_preferences<br/>widget_tokens<br/>workspace_invites<br/>workspace_members<br/>workspaces</code>"]
  class team mint
  team -.->|owned by| U
  ops["Admin & operations · 2<br/><code>admin_audit_log<br/>feature_flags</code>"]
  class ops indigo
  ops -.->|owned by| U
  growth["Growth · 7<br/><code>cancel_feedback<br/>feature_interest<br/>newsletter_subscribers<br/>product_funnel_events<br/>referral_credit_recovery<br/>referrals<br/>tool_ratings</code>"]
  class growth sand
  growth -.->|owned by| U
  growth -->|scoped to workspace| team
  security["Security & privacy · 5<br/><code>key_access_log<br/>known_devices<br/>legal_acceptances<br/>mfa_recovery_codes<br/>user_data_retention</code>"]
  class security rose
  security -.->|owned by| U
```
