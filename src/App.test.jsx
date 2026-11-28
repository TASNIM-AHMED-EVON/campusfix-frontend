import { render, screen } from '@testing-library/react';
import App from './App.jsx';

describe('App scaffold', () => {
  it('shows the CampusFix name', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'CampusFix' })).toBeInTheDocument();
  });
});
