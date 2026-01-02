import { Cloud, CloudRain, Wind, Zap, Database } from "lucide-react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

const metrics = [
  {
    title: "Active Datasets",
    value: "7",
    description: "Climate modeling datasets",
    icon: Cloud,
    color: "text-blue-400",
  },
  {
    title: "Total Files",
    value: "10K+",
    description: "Indexed and catalogued",
    icon: Wind,
    color: "text-cyan-400",
  },
  {
    title: "Storage Used",
    value: "2.3TB",
    description: "Research data archive",
    icon: CloudRain,
    color: "text-purple-400",
  },
  {
    title: "Last Updated",
    value: "Today",
    description: "Continuous monitoring",
    icon: Zap,
    color: "text-amber-400",
  },
]

export const metadata = {
  title: "Dashboard - TRUSS Project",
  description: "Climate modeling research data management",
}

export default function Dashboard() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-slate-900 pt-20 pb-12">
      {/* Header */}
      <div className="px-6 md:px-8 lg:px-12 mb-12">
        <div className="max-w-6xl">
          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-3">Climate Data Hub</h1>
          <p className="text-lg text-muted-foreground">TRUSS Project Research Platform</p>
        </div>
      </div>

      {/* Main Access Card */}
      <div className="px-6 md:px-8 lg:px-12 max-w-6xl mb-12">
        <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all hover:shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Database className="w-8 h-8 text-primary" />
              <div>
                <CardTitle className="text-2xl">Climate Datasets</CardTitle>
                <CardDescription>Access TRUSS project research data</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-foreground">
              Browse and download SAI climate modeling datasets outputs.
            </p>
            <Link href="/datasets">
              <Button className="w-full">Browse Datasets</Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Metrics Grid */}
      {/* <div className="px-6 md:px-8 lg:px-12 max-w-6xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {metrics.map((metric) => {
            const Icon = metric.icon
            return (
              <Card
                key={metric.title}
                className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-colors"
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-base text-muted-foreground">{metric.title}</CardTitle>
                    </div>
                    <Icon className={`${metric.color} w-6 h-6`} />
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-foreground mb-1">{metric.value}</div>
                  <CardDescription>{metric.description}</CardDescription>
                </CardContent>
              </Card>
            )
          })}
        </div> */}

        {/* About Section */}
        {/* <Card className="bg-card/50 backdrop-blur-sm border-border/50">
          <CardHeader>
            <CardTitle>About TRUSS Climate Data</CardTitle>
            <CardDescription>Understanding our research datasets</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-foreground">
              The TRUSS (Transparent Robust Understanding of Simulations and Sustainability) project maintains
              comprehensive climate modeling datasets essential for climate research and policy making.
            </p>
            <p className="text-foreground">
              Our datasets include output from major climate models (ARISE, RCP8.5, SSP2-4.5), reanalysis data (ERA5),
              and gridded datasets (GEOMIP) that power climate impact assessments and research initiatives.
            </p>
            <p className="text-muted-foreground text-sm mt-4">
              Access the full dataset collection from the Datasets page to explore, filter, and download specific
              climate modeling outputs.
            </p>
          </CardContent>
        </Card>
      </div> */}

      {/* Background gradient accent */}
      <div className="fixed -z-10 top-0 left-0 w-full h-full opacity-30 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/3 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
      </div>
    </div>
  )
}
