import ConverterApp from './components/ConverterApp';
import HomeIntro from './components/HomeIntro';

export default function HomePage() {
  return <ConverterApp intro={<HomeIntro />} />;
}
