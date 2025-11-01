import Image from 'next/image';
import Link from 'next/link';

interface LogoProps {
  className?: string;
  width?: number;
  height?: number;
}

export const Logo = ({ className, width = 120, height = 40 }: LogoProps) => {
  return (
    <Link href="/">
      <Image
        src="/assets/Taskflow-logo.png"
        alt="TaskFlow Logo"
        width={width}
        height={height}
        className={className}
        priority
      />
    </Link>
  );
};