import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import {BrowserRouter} from 'react-router-dom';
import {AppProviders} from './components/Provider/AppProviders';
import {createTheme, ThemeProvider} from '@mui/material/styles';
import {ukUA} from '@mui/material/locale';

const theme = createTheme({}, ukUA);

ReactDOM.createRoot(document.getElementById('root')!).render(
    <ThemeProvider theme={theme}>
        <AppProviders>
            <BrowserRouter>
                <App/>
            </BrowserRouter>
        </AppProviders>
    </ThemeProvider>
);
