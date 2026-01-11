import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Typography, Box, Paper } from '@mui/material';
import ProductRegistrationForm from '../components/ProductRegistrationForm';
import { registerProduct } from '../services/api';

const ProductRegistrationPage: React.FC = () => {
  const navigate = useNavigate();

  const handleSubmit = async (formData: any) => {
    await registerProduct(formData);
  };

  const handleSuccess = () => {
    navigate('/dashboard');
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 600, mb: 1 }}>
          Product Registration
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Register a new product with complete batch and packaging details
        </Typography>
      </Box>

      <ProductRegistrationForm onSubmit={handleSubmit} onSuccess={handleSuccess} />
    </Container>
  );
};

export default ProductRegistrationPage;
