# The Small Files Problem on Databricks: Compaction, Layout, and What's Automatic

A flipbook of notes on a problem most people meet eventually. The short version: Databricks now automates most of the historical fixes — but which ones, on which tables, and what knobs you still own depends on details that rarely show up in the same post.

Structure: **6 chapters, 10 pages**. Each page is designed for a two-column slide layout.

> *A note on scope.* This covers Delta on Databricks. Iceberg gets called out where the docs explicitly cover it. "UC managed" means a Unity Catalog managed table — the requirement for several of the automatic features below.
