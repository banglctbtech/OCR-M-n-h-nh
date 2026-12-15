use thiserror::Error;

pub type Result<T> = std::result::Result<T, BackendError>;

#[derive(Debug, Error)]
pub enum BackendError {
    #[error("WFP engine error: {0}")]
    Engine(String),

    #[error("filter error: {0}")]
    Filter(String),

    #[error("event subscription error: {0}")]
    Events(String),

    #[error("not supported on this platform: {0}")]
    UnsupportedPlatform(String),

    #[error("invalid argument: {0}")]
    InvalidArgument(String),
}
