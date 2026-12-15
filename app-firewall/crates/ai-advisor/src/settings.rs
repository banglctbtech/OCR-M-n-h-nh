use serde::{Deserialize, Serialize};

/// User-controlled AI defense settings. Safe defaults: offline only, no auto-block.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct AiSettings {
    /// Enable the local anomaly scorer (default: true).
    pub local_scorer_enabled: bool,
    /// Enable optional remote LLM/reputation provider (default: false).
    pub remote_provider_enabled: bool,
    /// If true, treat high-confidence Block recommendations as automatic blocks.
    /// **Defaults to false** — AI recommends only.
    pub auto_block_on_recommend: bool,
    /// Score threshold (0.0–1.0) above which a recommendation is "strong".
    pub strong_score_threshold: f64,
}

impl Default for AiSettings {
    fn default() -> Self {
        Self {
            local_scorer_enabled: true,
            remote_provider_enabled: false,
            auto_block_on_recommend: false,
            strong_score_threshold: 0.75,
        }
    }
}

impl AiSettings {
    pub fn should_auto_block(&self, score: f64, suggests_block: bool) -> bool {
        self.auto_block_on_recommend
            && suggests_block
            && score >= self.strong_score_threshold
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn defaults_are_safe() {
        let s = AiSettings::default();
        assert!(s.local_scorer_enabled);
        assert!(!s.remote_provider_enabled);
        assert!(!s.auto_block_on_recommend);
        assert!(!s.should_auto_block(0.99, true));
    }

    #[test]
    fn auto_block_requires_setting_and_threshold() {
        let mut s = AiSettings::default();
        s.auto_block_on_recommend = true;
        assert!(!s.should_auto_block(0.5, true));
        assert!(s.should_auto_block(0.8, true));
        assert!(!s.should_auto_block(0.9, false));
    }
}
