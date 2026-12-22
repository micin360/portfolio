---
title: "PCG Foliage"
description: "Procedurally placed vegetation, landscape brushes, scattering along curves and a wind system in the shader."
order: 1
types: [unreal]
tools: ["Unreal Engine 5", "PCG", "Niagara", "DaVinci Resolve"]
tags: []
thumbnail: /images/projects/pcg-foliage.svg
thumbnailAlt: "Placeholder preview – project images coming soon"
gallery: []
videos:
  - url: https://youtube.com/shorts/kmoKoBlQDMs
links: []
featured: true
---

Landscape brushes – projecting heightmaps onto the landscape for a non-destructive workflow; scattering – along curves while sampling the surface normals; the scattered rocks also block foliage. Mushrooms spawn only near certain other foliage types.

All vegetation is placed procedurally; wind system in the shader – 2× WPO, combined for larger movements as well as leaf twitching.

Added a Niagara system for rain, exported as EXR, set up an OCIO profile, used an ACEScg workflow, graded in DaVinci.
