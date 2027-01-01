import {useState} from 'react';
import {Container, Box, Typography, TextField, Button, IconButton} from '@mui/material';
import {Visibility, VisibilityOff} from '@mui/icons-material';
import {loginUser} from "../../api/_user";
import {useAuth} from "../context/AuthContext";
import {useNavigate} from "react-router-dom";
import {useSnackbarMessage} from "../Provider/SnackbarMessageContext";

const Login: React.FC = () => {
    const [username, setUsername] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [error, setError] = useState<string>('');
    const [showPassword, setShowPassword] = useState<boolean>(false); // Стан для показу пароля
    const {login} = useAuth();
    const navigate = useNavigate();
    const {showSnackbarMessage} = useSnackbarMessage();

    function isLocalStorageAvailable() {
        try {
            const testKey = '__test__';
            localStorage.setItem(testKey, testKey);
            localStorage.removeItem(testKey);
            return true;
        } catch (e) {
            return false;
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            const token = await loginUser(username, password); // Викликаємо функцію для логіну
            if (isLocalStorageAvailable()) {
                localStorage.setItem('token', token); // Зберігаємо токен
            }
            await login(token); // Перевіряємо токен на сервері та завантажуємо ролі
            showSnackbarMessage('Ви ввійшли в систему', 'success')
            navigate('/crm_front_react/'); // Перенаправляємо на захищену сторінку після логіну
        } catch (error) {
            setError('Неправильне ім’я користувача або пароль');
            console.error('Login failed', error);
        }
    };

    return (
        <Container maxWidth="xs">
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    padding: 3,
                    marginTop: 8,
                    borderRadius: 2,
                    boxShadow: 3,
                }}
            >
                <Typography variant="h5" gutterBottom>
                    Вхід до системи
                </Typography>
                <form onSubmit={handleSubmit} style={{width: '100%'}}>
                    <TextField
                        label="Ім’я користувача"
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        required
                    />
                    <TextField
                        label="Пароль"
                        type={showPassword ? 'text' : 'password'} // Перемикання типу
                        variant="outlined"
                        fullWidth
                        margin="normal"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        InputProps={{
                            endAdornment: (
                                <IconButton
                                    onClick={() => setShowPassword(!showPassword)}
                                    edge="end"
                                >
                                    {showPassword ? <VisibilityOff/> : <Visibility/>}
                                </IconButton>
                            ),
                        }}
                    />
                    {error && (
                        <Typography color="error" variant="body2" align="center" sx={{marginTop: 2}}>
                            {error}
                        </Typography>
                    )}
                    <Button
                        type="submit"
                        variant="contained"
                        color="primary"
                        fullWidth
                        sx={{marginTop: 2}}
                    >
                        Вхід до системи
                    </Button>
                </form>
            </Box>
        </Container>
    );
};

export default Login