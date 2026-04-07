# Skill: Database ABM App Framework
Name: database_abm_app
Description: Framework para crear aplicaciones de gestión de datos masivos con React, Supabase y Netlify.

## Core Architecture
- **Tech Stack**: React (Vite) + Supabase Client + Vanilla CSS.
- **Connection**: Direct Supabase client interaction (No backend middleware).

## Implementation Rules
1. **No Limits Loading**: Always use recursive fetching for the database view.
   ```javascript
   let from = 0;
   while (hasMore) {
     const { data } = await supabase.from('table').select('*').range(from, from+999);
     loadedData = [...loadedData, ...data];
     if (data.length < 1000) hasMore = false;
     from += 1000;
   }
   ```
2. **Maintenance View**: Table must include per-column filtering in the `<thead>` for easy data cleanup.
3. **Fast ABM**: ABM form should start with an ID search that populates the entire form state using `useEffect`.
4. **Netlify Optimization**: Always include `_redirects` in the `public` folder to prevent 404 errors on refresh.

## CSS Design Tokens
- Neutral Blue/Gray Palette: `--primary-blue: #2563eb; --bg-main: #f8fafc;`
- Status Indicators: Use simple Habilitado/Inhabilitado (Green/Red) logic.
