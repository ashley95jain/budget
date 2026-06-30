# Couple Budget

An Expo React Native app for one couple to manage monthly shared expenses.

## Features

- Set and update a monthly shared budget.
- Add expenses with amount, title, category, and who paid.
- See spent, remaining, progress, couple split, category totals, and recent expenses.
- Persist data locally with AsyncStorage.
- Publish the latest monthly summary to an iOS WidgetKit extension through an app-group UserDefaults bridge in custom iOS builds.

## Getting started

```bash
npm install
npm run start
```

Use Expo Go for the JavaScript app experience. The iOS widget requires a custom native build because widgets are native iOS extensions.

## iOS widget

The widget is wired through `plugins/withBudgetWidget.js`. During:

```bash
npx expo prebuild --platform ios
```

the plugin copies files from `ios-widget/` into the generated iOS project, adds a `BudgetWidget` WidgetKit extension target, and grants the app group entitlement `group.com.example.couplebudget` to the app and widget.

The app writes widget data through the local Expo module in `modules/shared-budget-storage`. On Android or Expo Go, that module safely no-ops while the app continues using AsyncStorage.
