# Changelog

Mọi thay đổi đáng chú ý của `core_infra_ai` được ghi nhận tại đây theo Semantic Versioning.

## [0.1.0] - 2026-12-24 (Phase 1)
### Added
- `core/templates/`: 4 khuôn chuẩn (`feature-spec`, `implementation-plan`, `adr`, `code-review`).
- `core/workflows/`: 4 quy trình gọn nhẹ (`plan-feature`, `implement`, `debug-root-cause`, `review-pr`).
- `core/skills/`: 3 skills chuẩn mở `SKILL.md` (`spec-writing`, `systematic-debug`, `code-review`).
- `core/precedence.md`: Bảng thứ tự ưu tiên chỉ dẫn 4 tầng (`T0 → T3`).
- `core/AGENTS.template.md`: Mẫu `AGENTS.md` tái sử dụng (<100 dòng).
- `manifest.yaml` & `scripts/sync-to-project.sh`: Đồng bộ bộ khung Core sang `.agents/` của dự án đích mà không đụng vào Project Overlay.
