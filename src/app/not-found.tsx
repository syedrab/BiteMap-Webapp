import Link from 'next/link';
import { Home, Map, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="min-h-[calc(100vh-64px)] flex items-center justify-center px-4">
      <div className="text-center space-y-6">
        <div className="space-y-2">
          <h1 className="text-6xl font-bold text-muted-foreground">404</h1>
          <h2 className="text-2xl font-semibold">Page Not Found</h2>
          <p className="text-muted-foreground max-w-md">
            Sorry, we couldn't find the page you're looking for. Perhaps you've mistyped
            the URL or the page has moved.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button asChild>
            <Link href="/">
              <Home className="h-4 w-4 mr-2" />
              Go Home
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/map">
              <Map className="h-4 w-4 mr-2" />
              Explore Map
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/creators">
              <Search className="h-4 w-4 mr-2" />
              Browse Creators
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
