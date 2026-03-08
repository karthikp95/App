# CaterPro - Catering Business Management App

## Overview
A complete offline catering business management app built with React Native / Expo. Designed for Android tablets and mobile devices. Used by catering owners during client meetings.

## Features
- **New Client Order** - Enter client details, select menu items from categories, build cart
- **Menu Categories** - Grid of categories (Breakfast, Starters, Main Course, Roti, etc.)
- **Food Items** - Grid of food items per category with favorites, add to cart
- **Cart** - View selected items grouped by category, remove items
- **Order Summary** - Client details + selected items, generate PDF (with/without images)
- **Client History** - View past orders, reuse previous menus for new clients
- **Quick Search** - Search all menu items, view favorites
- **Manage Menu** - Add/edit/delete categories and food items with image picker
- **Export Backup** - Export all client & order data as CSV file

## Architecture

### Frontend (Expo Router - Stack Navigation)
- `app/_layout.tsx` - Root layout with providers (no tabs)
- `app/index.tsx` - Home Screen
- `app/client-details.tsx` - Client info form
- `app/categories.tsx` - Menu category grid
- `app/food-items.tsx` - Food items grid per category
- `app/cart.tsx` - Cart screen
- `app/summary.tsx` - Order summary + PDF generation
- `app/history.tsx` - Client history with reuse menu
- `app/manage-menu.tsx` - Category management
- `app/manage-items.tsx` - Food item management per category
- `app/search.tsx` - Search + favorites

### State Management
- `context/AppContext.tsx` - Main app context (categories, items, cart, clients)
- `lib/storage.ts` - AsyncStorage data layer

### Data Storage
All data stored locally with AsyncStorage (fully offline):
- Clients
- Order items
- Menu categories  
- Menu items

## Technology Stack
- React Native + Expo
- Expo Router (file-based routing, stack navigation)
- AsyncStorage (local offline storage)
- expo-print + expo-sharing (PDF generation)
- expo-file-system + expo-sharing (CSV backup export)
- expo-image-picker (food/category photos)

## Design
- Color Palette: Warm saffron/orange (#E8600A) with cream backgrounds
- Font: Inter (400, 500, 600, 700)
- Style: Clean, professional, tablet-optimized

## Default Data
App seeds default categories and items on first launch:
- Categories: Breakfast, Welcome Drinks, Starters, Main Course, Roti, Rice Items, Ice Cream, Evening Snacks, Dinner
- Sample items pre-loaded for each category
