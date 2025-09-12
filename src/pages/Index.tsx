import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Download, FileText, User, Briefcase, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { generateResume } from "@/lib/generateResume";

const Index = () => {
  const [personalInfo, setPersonalInfo] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedResume, setGeneratedResume] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("professional");

  const resumeTemplates = [
    { id: "professional", name: "Professional", description: "Clean and modern design for corporate roles" },
    { id: "creative", name: "Creative", description: "Bold design for creative industries" },
    { id: "technical", name: "Technical", description: "Structured layout for tech roles" },
    { id: "minimal", name: "Minimal", description: "Simple and elegant design" }
  ];

  const handleGenerateResume = async () => {
    if (!personalInfo.trim()) {
      toast.error("Please enter your personal information");
      return;
    }

    setIsGenerating(true);
    try {
      // Simulate AI processing
      await new Promise(resolve => setTimeout(resolve, 1200));

      const output = generateResume(personalInfo, jobDescription, selectedTemplate);
      setGeneratedResume(output);
      toast.success("Resume generated successfully!");
    } catch (error) {
      toast.error("Failed to generate resume. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownload = (format: string) => {
    if (!generatedResume) {
      toast.error("Please generate a resume first");
      return;
    }
    
    toast.success(`Downloading resume as ${format.toUpperCase()}`);
    // Here you would implement actual download functionality
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-accent/20">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">
            CareerCraft Resume Engine
          </h1>
          <p className="text-lg text-muted-foreground">
            AI-powered ATS-friendly resume builder tailored to job descriptions
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Input Section */}
          <div className="space-y-6">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="w-5 h-5 text-primary" />
                  Personal Information
                </CardTitle>
                <CardDescription>
                  Paste or type all your personal details, experience, skills, and education in free-form text
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Enter your complete professional information here...

Example:
John Doe, Software Engineer
Email: john@email.com, Phone: (555) 123-4567
Location: San Francisco, CA

EXPERIENCE:
- Software Engineer at TechCorp (2022-present): Developed web applications using React and Node.js, led team of 3 developers, improved performance by 40%
- Junior Developer at StartupXYZ (2020-2022): Built microservices, worked with databases, implemented CI/CD

SKILLS:
Programming: JavaScript, TypeScript, Python, React, Node.js
Tools: Git, Docker, AWS, PostgreSQL

EDUCATION:
Bachelor of Computer Science, University of Technology (2016-2020)

CERTIFICATIONS:
AWS Certified Solutions Architect"
                  value={personalInfo}
                  onChange={(e) => setPersonalInfo(e.target.value)}
                  className="min-h-[300px] resize-none"
                />
              </CardContent>
            </Card>

            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="w-5 h-5 text-primary" />
                  Job Description (Optional)
                </CardTitle>
                <CardDescription>
                  Paste the job description to tailor your resume for better ATS matching
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  placeholder="Paste the job description here to optimize your resume for ATS systems...

Example:
We are looking for a Senior Software Engineer with 5+ years of experience in React, Node.js, and cloud technologies. The ideal candidate should have experience with microservices, CI/CD, and team leadership..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  className="min-h-[150px] resize-none"
                />
              </CardContent>
            </Card>

            <Button 
              onClick={handleGenerateResume}
              disabled={isGenerating}
              className="w-full"
              size="lg"
            >
              {isGenerating ? (
                <>
                  <Sparkles className="w-4 h-4 mr-2 animate-spin" />
                  Generating AI Resume...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Generate AI Resume
                </>
              )}
            </Button>
          </div>

          {/* Output Section */}
          <div className="space-y-6">
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary" />
                  Resume Templates
                </CardTitle>
                <CardDescription>
                  Choose from ATS-optimized templates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3">
                  {resumeTemplates.map((template) => {
                    const isActive = selectedTemplate === template.id;
                    return (
                      <Card
                        key={template.id}
                        onClick={() => setSelectedTemplate(template.id)}
                        className={`cursor-pointer transition-shadow border-2 hover:shadow-md hover:border-primary/30 ${isActive ? "border-primary ring-1 ring-primary/40" : ""}`}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isActive}
                      >
                        <CardContent className="p-4">
                          <h3 className="font-semibold text-sm">{template.name}</h3>
                          <p className="text-xs text-muted-foreground mt-1">{template.description}</p>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {generatedResume && (
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-primary" />
                      Generated Resume
                    </span>
                    <Badge variant="secondary" className="bg-green-100 text-green-800">
                      ATS Optimized
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="border rounded-lg p-4 bg-muted/30 max-h-[400px] overflow-y-auto">
                    <pre className="whitespace-pre-wrap text-sm font-mono">{generatedResume}</pre>
                  </div>
                  
                  <div className="flex gap-2 mt-4">
                    <Button 
                      onClick={() => handleDownload('pdf')}
                      className="flex-1"
                      variant="outline"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download PDF
                    </Button>
                    <Button 
                      onClick={() => handleDownload('docx')}
                      className="flex-1"
                      variant="outline"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download DOCX
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;