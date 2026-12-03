# FluxKit — Project Overview

## What FluxKit Is

FluxKit is a modular, multi-use-case web application platform built with Angular, Node.js, Three.js, and Unity WebGL. The same codebase powers two distinct product experiences, each sharing the same underlying engine, module system, and component library.

## The Two Use Cases

### 1. Learning Game Platform
An education website where learners complete courses by playing 3D games. Concepts are taught through interactive gameplay rather than passive reading. Players navigate environments, complete challenges, and unlock course content by progressing through game levels.

### 2. Car Manufacturing Configurator
A website for a car manufacturer where customers visually configure their vehicle — choosing body style, color, wheels, interior, and features — using a real-time 3D viewer. When satisfied, they submit a build request to the manufacturer before purchase.

## Core Philosophy

- Every discrete behavior (a character running, a zombie screaming, a drag-and-drop interaction) is a **self-contained module**.
- Features are **composed** from modules rather than duplicated or hard-coded per use case.
- The platform must be extensible — new use cases can be added without touching existing ones.
- Code readability and maintainability take priority over clever shortcuts.

## Asking Before Adding Tech

If a new library, framework, or service is needed that is not in the approved tech stack, **always ask the user before incorporating it**. Document the reason and the user's decision.
