---
title: "PCG Foliage"
description: "Procedurálně umístěná vegetace, landscape brushes, scattering okolo křivek a wind system v shaderu."
order: 1
types: [unreal]
tools: ["Unreal Engine 5", "PCG", "Niagara", "DaVinci Resolve"]
tags: []
thumbnail: /images/projects/pcg-foliage.svg
thumbnailAlt: "Zástupný náhled – obrázky projektu budou doplněny"
gallery: []
videos:
  - url: https://youtube.com/shorts/kmoKoBlQDMs
links: []
featured: true
---

Landscape brushes – projectování heightmaps na landscape pro nedestruktivní workflow; scattering – okolo křivek, zároveň samplování normál povrchu, scatterované kameny zároveň blokují foliage. Houby spawnují pouze v blízkosti určitých jiných typů foliage.

Veškerá vegetace umístěna procedurálně; wind system v shaderu – 2x WPO, kombinuji pro větší pohyby a zároveň twitching listů.

Přidán Niagara system pro déšť, exportováno jako EXR, nastaven OCIO profil, použit ACEScg workflow, gradováno v DaVinci.
