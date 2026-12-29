/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Hebrew UI in Rubik (real bold weights); English words use Varela Round (.en)
      fontFamily: { round: ['Rubik', '"Varela Round"', 'system-ui', 'sans-serif'] },
      colors: { cream: '#fef9ef' },
      keyframes: {
        pop: { '0%': { transform: 'scale(.6)', opacity: '0' }, '70%': { transform: 'scale(1.1)' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        wiggle: { '0%,100%': { transform: 'translateX(0)' }, '20%,60%': { transform: 'translateX(-10px)' }, '40%,80%': { transform: 'translateX(10px)' } },
        bob: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
        dance: { '0%,100%': { transform: 'rotate(0) translateY(0)' }, '25%': { transform: 'rotate(-10deg) translateY(-10px)' }, '75%': { transform: 'rotate(10deg) translateY(-10px)' } },
        floatUp: { '0%': { transform: 'translateY(0) scale(.8)', opacity: '0' }, '15%': { opacity: '1', transform: 'translateY(-10px) scale(1.2)' }, '100%': { transform: 'translateY(-90px) scale(1)', opacity: '0' } },
        shake: { '0%,100%': { transform: 'rotate(0)' }, '20%': { transform: 'rotate(-8deg)' }, '40%': { transform: 'rotate(8deg)' }, '60%': { transform: 'rotate(-5deg)' }, '80%': { transform: 'rotate(5deg)' } },
        eat: { '0%': { transform: 'translate(-50%, 90px) scale(1)', opacity: '1' }, '70%': { transform: 'translate(-50%, 0) scale(.5)', opacity: '1' }, '100%': { transform: 'translate(-50%, 10px) scale(.1)', opacity: '0' } },
        glow: { '0%,100%': { boxShadow: '0 0 0 0 rgba(250,204,21,.9)' }, '50%': { boxShadow: '0 0 0 14px rgba(250,204,21,0)' } },
      },
      animation: {
        pop: 'pop .35s ease-out both',
        wiggle: 'wiggle .45s ease-in-out',
        bob: 'bob 2.4s ease-in-out infinite',
        glow: 'glow 1.2s ease-in-out infinite',
        eat: 'eat .9s ease-in forwards',
        dance: 'dance .6s ease-in-out 3',
        floatUp: 'floatUp 1.1s ease-out forwards',
        shake: 'shake .8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
