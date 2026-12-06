import { useState, useMemo } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { medicines } from "@/data/medicines";
import { 
  Search, 
  Leaf, 
  ChevronRight,
  ChevronDown,
  Pill,
  Heart,
  Brain,
  Bone,
  Thermometer,
  Wind,
  Activity,
  Stethoscope,
  Sparkles,
  Eye,
  Baby,
  Users,
  Droplets,
  Sun,
  Moon,
  Filter
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import Layout from "@/components/layout/Layout";
import SEO from "@/components/SEO";
import LocalizedLink from "@/components/LocalizedLink";

import { herbProfiles } from "@/data/herbProfiles";

// Comprehensive symptom to herb mappings
const symptomHerbMappings: Record<string, {
  symptom: string;
  symptomHi: string;
  description: string;
  descriptionHi: string;
  herbs: string[];
  medicines: string[];
  icon: any;
  category: string;
}> = {
  // Pain & Musculoskeletal
  "joint-pain": {
    symptom: "Joint Pain",
    symptomHi: "जोड़ों का दर्द",
    description: "Inflammation and pain in joints, common in arthritis and aging",
    descriptionHi: "जोड़ों में सूजन और दर्द, गठिया और उम्र बढ़ने में आम",
    herbs: ["guggulu", "ashwagandha", "shilajit", "turmeric"],
    medicines: ["med-8", "med-9", "med-10"],
    icon: Bone,
    category: "pain"
  },
  "back-pain": {
    symptom: "Back Pain",
    symptomHi: "पीठ दर्द",
    description: "Lower back pain, sciatica, and spinal discomfort",
    descriptionHi: "पीठ के निचले हिस्से में दर्द, साइटिका और रीढ़ की असुविधा",
    herbs: ["guggulu", "ashwagandha", "turmeric"],
    medicines: ["med-9"],
    icon: Bone,
    category: "pain"
  },
  "headache": {
    symptom: "Headache & Migraine",
    symptomHi: "सिरदर्द और माइग्रेन",
    description: "Tension headaches, migraines, and chronic head pain",
    descriptionHi: "तनाव सिरदर्द, माइग्रेन और पुराना सिर दर्द",
    herbs: ["brahmi", "ashwagandha"],
    medicines: ["med-21", "med-22", "med-23"],
    icon: Brain,
    category: "neurological"
  },

  // Digestive
  "acidity": {
    symptom: "Acidity & Heartburn",
    symptomHi: "एसिडिटी और सीने में जलन",
    description: "Acid reflux, hyperacidity, and burning sensation",
    descriptionHi: "एसिड रिफ्लक्स, हाइपर एसिडिटी और जलन",
    herbs: ["amla", "shatavari", "triphala"],
    medicines: ["med-12", "med-13", "med-14"],
    icon: Thermometer,
    category: "digestive"
  },
  "constipation": {
    symptom: "Constipation",
    symptomHi: "कब्ज",
    description: "Difficulty in bowel movements and hard stools",
    descriptionHi: "मल त्याग में कठिनाई और कठोर मल",
    herbs: ["triphala", "amla"],
    medicines: ["med-15", "med-16", "med-17"],
    icon: Activity,
    category: "digestive"
  },
  "bloating": {
    symptom: "Bloating & Gas",
    symptomHi: "पेट फूलना और गैस",
    description: "Abdominal distension, flatulence, and discomfort",
    descriptionHi: "पेट में सूजन, पेट फूलना और असुविधा",
    herbs: ["triphala", "turmeric"],
    medicines: ["med-17"],
    icon: Activity,
    category: "digestive"
  },

  // Respiratory
  "cough": {
    symptom: "Cough & Cold",
    symptomHi: "खांसी और सर्दी",
    description: "Dry cough, productive cough, and common cold",
    descriptionHi: "सूखी खांसी, बलगम वाली खांसी और सामान्य सर्दी",
    herbs: ["tulsi", "turmeric", "giloy"],
    medicines: ["med-18", "med-19", "med-20"],
    icon: Wind,
    category: "respiratory"
  },
  "breathing": {
    symptom: "Breathing Difficulty",
    symptomHi: "सांस लेने में कठिनाई",
    description: "Shortness of breath, asthma, and respiratory weakness",
    descriptionHi: "सांस की तकलीफ, अस्थमा और श्वसन कमजोरी",
    herbs: ["tulsi", "turmeric"],
    medicines: ["med-18", "med-19"],
    icon: Wind,
    category: "respiratory"
  },

  // Cardiovascular
  "high-bp": {
    symptom: "High Blood Pressure",
    symptomHi: "उच्च रक्तचाप",
    description: "Hypertension and elevated blood pressure",
    descriptionHi: "हाइपरटेंशन और ऊंचा रक्तचाप",
    herbs: ["arjuna", "brahmi", "ashwagandha"],
    medicines: ["med-5", "med-6", "med-7"],
    icon: Heart,
    category: "cardiovascular"
  },
  "heart-weakness": {
    symptom: "Heart Weakness",
    symptomHi: "हृदय की कमजोरी",
    description: "Cardiac weakness, palpitations, and heart health",
    descriptionHi: "हृदय की कमजोरी, धड़कन और हृदय स्वास्थ्य",
    herbs: ["arjuna", "ashwagandha"],
    medicines: ["med-6"],
    icon: Heart,
    category: "cardiovascular"
  },

  // Mental Health
  "anxiety": {
    symptom: "Anxiety & Stress",
    symptomHi: "चिंता और तनाव",
    description: "Anxiety disorders, chronic stress, and nervousness",
    descriptionHi: "चिंता विकार, पुराना तनाव और घबराहट",
    herbs: ["ashwagandha", "brahmi", "tulsi"],
    medicines: ["med-27", "med-28", "med-29"],
    icon: Brain,
    category: "mental"
  },
  "insomnia": {
    symptom: "Insomnia",
    symptomHi: "अनिद्रा",
    description: "Difficulty sleeping, poor sleep quality, and restlessness",
    descriptionHi: "सोने में कठिनाई, खराब नींद की गुणवत्ता और बेचैनी",
    herbs: ["ashwagandha", "brahmi"],
    medicines: ["med-5", "med-27"],
    icon: Moon,
    category: "mental"
  },
  "memory": {
    symptom: "Memory & Focus",
    symptomHi: "स्मृति और एकाग्रता",
    description: "Poor memory, lack of concentration, and brain fog",
    descriptionHi: "कमजोर याददाश्त, एकाग्रता की कमी और मानसिक धुंधलापन",
    herbs: ["brahmi", "ashwagandha", "shilajit"],
    medicines: ["med-23", "med-28"],
    icon: Brain,
    category: "mental"
  },

  // Metabolic
  "diabetes": {
    symptom: "High Blood Sugar",
    symptomHi: "उच्च रक्त शर्करा",
    description: "Diabetes management and blood sugar control",
    descriptionHi: "मधुमेह प्रबंधन और रक्त शर्करा नियंत्रण",
    herbs: ["neem", "turmeric", "giloy", "amla"],
    medicines: ["med-1", "med-2", "med-3", "med-4"],
    icon: Activity,
    category: "metabolic"
  },
  "obesity": {
    symptom: "Obesity & Weight",
    symptomHi: "मोटापा और वजन",
    description: "Weight management, metabolism boost, and fat reduction",
    descriptionHi: "वजन प्रबंधन, चयापचय वृद्धि और वसा कमी",
    herbs: ["guggulu", "triphala", "turmeric"],
    medicines: ["med-24", "med-25", "med-26"],
    icon: Activity,
    category: "metabolic"
  },

  // Skin
  "skin-rashes": {
    symptom: "Skin Rashes & Eczema",
    symptomHi: "त्वचा पर चकत्ते और एक्जिमा",
    description: "Skin rashes, eczema, psoriasis, and dermatitis",
    descriptionHi: "त्वचा पर चकत्ते, एक्जिमा, सोरायसिस और जिल्द की सूजन",
    herbs: ["neem", "turmeric", "amla"],
    medicines: ["med-30", "med-31", "med-32"],
    icon: Sparkles,
    category: "skin"
  },
  "acne": {
    symptom: "Acne & Pimples",
    symptomHi: "मुंहासे और फुंसियां",
    description: "Acne, pimples, and facial skin issues",
    descriptionHi: "मुंहासे, फुंसियां और चेहरे की त्वचा की समस्याएं",
    herbs: ["neem", "turmeric", "amla"],
    medicines: ["med-30"],
    icon: Sparkles,
    category: "skin"
  },

  // General Health
  "weakness": {
    symptom: "Weakness & Fatigue",
    symptomHi: "कमजोरी और थकान",
    description: "General weakness, low energy, and chronic fatigue",
    descriptionHi: "सामान्य कमजोरी, कम ऊर्जा और पुरानी थकान",
    herbs: ["ashwagandha", "shilajit", "amla", "giloy"],
    medicines: ["med-1", "med-10"],
    icon: Stethoscope,
    category: "general"
  },
  "immunity": {
    symptom: "Low Immunity",
    symptomHi: "कमजोर रोग प्रतिरोधक क्षमता",
    description: "Frequent infections, weak immune system",
    descriptionHi: "बार-बार संक्रमण, कमजोर प्रतिरक्षा प्रणाली",
    herbs: ["giloy", "tulsi", "amla", "ashwagandha"],
    medicines: ["med-14", "med-20"],
    icon: Stethoscope,
    category: "general"
  },

  // Women's Health
  "menstrual": {
    symptom: "Menstrual Issues",
    symptomHi: "मासिक धर्म की समस्याएं",
    description: "Irregular periods, painful menstruation, and PMS",
    descriptionHi: "अनियमित पीरियड्स, दर्दनाक मासिक धर्म और पीएमएस",
    herbs: ["shatavari", "ashwagandha"],
    medicines: [],
    icon: Users,
    category: "womens"
  },
  "menopause": {
    symptom: "Menopause Symptoms",
    symptomHi: "रजोनिवृत्ति के लक्षण",
    description: "Hot flashes, mood swings, and hormonal changes",
    descriptionHi: "गर्म चमक, मूड स्विंग और हार्मोनल परिवर्तन",
    herbs: ["shatavari", "ashwagandha", "brahmi"],
    medicines: [],
    icon: Users,
    category: "womens"
  }
};

const categories = [
  { id: "all", label: "All Symptoms", labelHi: "सभी लक्षण", icon: Leaf },
  { id: "pain", label: "Pain", labelHi: "दर्द", icon: Bone },
  { id: "digestive", label: "Digestive", labelHi: "पाचन", icon: Activity },
  { id: "respiratory", label: "Respiratory", labelHi: "श्वसन", icon: Wind },
  { id: "cardiovascular", label: "Heart", labelHi: "हृदय", icon: Heart },
  { id: "mental", label: "Mental", labelHi: "मानसिक", icon: Brain },
  { id: "metabolic", label: "Metabolic", labelHi: "चयापचय", icon: Thermometer },
  { id: "skin", label: "Skin", labelHi: "त्वचा", icon: Sparkles },
  { id: "general", label: "General", labelHi: "सामान्य", icon: Stethoscope },
  { id: "womens", label: "Women's", labelHi: "महिला", icon: Users },
];

const herbCategories = [
  { id: "all", label: "All Herbs", labelHi: "सभी जड़ी-बूटियां" },
  { id: "adaptogen", label: "Adaptogens", labelHi: "एडाप्टोजेन" },
  { id: "immunity", label: "Immunity", labelHi: "प्रतिरक्षा" },
  { id: "digestive", label: "Digestive", labelHi: "पाचन" },
  { id: "neurological", label: "Brain", labelHi: "मस्तिष्क" },
  { id: "cardiovascular", label: "Heart", labelHi: "हृदय" },
  { id: "musculoskeletal", label: "Joints", labelHi: "जोड़" },
  { id: "skin", label: "Skin", labelHi: "त्वचा" },
  { id: "womens-health", label: "Women's", labelHi: "महिला" },
  { id: "rejuvenation", label: "Rejuvenation", labelHi: "कायाकल्प" },
];

const HerbMapping = () => {
  const { language } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSymptomCategory, setSelectedSymptomCategory] = useState("all");
  const [selectedHerbCategory, setSelectedHerbCategory] = useState("all");
  const [activeTab, setActiveTab] = useState("symptoms");

  const filteredSymptoms = useMemo(() => {
    return Object.entries(symptomHerbMappings).filter(([_, data]) => {
      const matchesCategory = selectedSymptomCategory === "all" || data.category === selectedSymptomCategory;
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch = 
        data.symptom.toLowerCase().includes(searchLower) ||
        data.symptomHi.includes(searchQuery) ||
        data.herbs.some(h => h.toLowerCase().includes(searchLower));
      
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedSymptomCategory]);

  const filteredHerbs = useMemo(() => {
    return Object.entries(herbProfiles).filter(([_, data]) => {
      const matchesCategory = selectedHerbCategory === "all" || data.category === selectedHerbCategory;
      const searchLower = searchQuery.toLowerCase();
      const matchesSearch = 
        data.name.toLowerCase().includes(searchLower) ||
        data.nameHi.includes(searchQuery) ||
        data.uses.some(u => u.toLowerCase().includes(searchLower)) ||
        data.usesHi.some(u => u.includes(searchQuery));
      
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedHerbCategory]);

  const getMedicine = (medId: string) => {
    return medicines.find(m => m.id === medId);
  };

  const getHerbProfile = (herbId: string) => {
    return herbProfiles[herbId];
  };

  return (
    <Layout>
      <SEO
        title={language === "hi" ? "आयुर्वेदिक जड़ी-बूटी मार्गदर्शिका | AyurVeda" : "Ayurvedic Herb Guide by Name & Use | AyurVeda"}
        description={language === "hi"
          ? "अश्वगंधा, ब्राह्मी और तुलसी सहित आयुर्वेदिक जड़ी-बूटियों के पारंपरिक उपयोग, गुण, खुराक और सावधानियां लक्षणों के अनुसार खोजें।"
          : "Explore Ayurvedic herbs by name, symptom, and health concern. Review traditional uses, properties, dosage guidance, and precautions for herbs such as ashwagandha, brahmi, and tulsi."}
      />
      <div className="min-h-screen bg-gradient-to-b from-background to-muted/30">
        {/* Hero Section */}
        <section className="py-12 md:py-16 bg-gradient-to-b from-primary/5 to-transparent">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full mb-6">
                <Leaf className="h-4 w-4" />
                <span className="text-sm font-medium">
                  {language === 'hi' ? 'आयुर्वेदिक ज्ञानकोश' : 'Ayurvedic Knowledge Base'}
                </span>
              </div>
              <h1 className="text-3xl md:text-5xl font-bold text-foreground mb-4">
                {language === 'hi' ? 'लक्षण से जड़ी-बूटी मार्गदर्शिका' : 'Symptom to Herb Guide'}
              </h1>
              <p className="text-lg text-muted-foreground mb-8">
                {language === 'hi' 
                  ? 'अपने स्वास्थ्य संबंधी समस्याओं के लिए सही आयुर्वेदिक जड़ी-बूटियां और औषधियां खोजें। प्राचीन ज्ञान, आधुनिक समझ।' 
                  : 'Find the right Ayurvedic herbs and medicines for your health concerns. Ancient wisdom, modern understanding.'}
              </p>

              {/* Search Bar */}
              <div className="relative max-w-xl mx-auto">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder={language === 'hi' ? 'लक्षण, जड़ी-बूटी या रोग खोजें...' : 'Search symptoms, herbs, or conditions...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-12 h-14 text-base bg-background border-2 focus:border-primary rounded-xl"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="py-8 md:py-12">
          <div className="container mx-auto px-4">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
              <TabsList className="grid w-full max-w-md mx-auto grid-cols-2 h-12">
                <TabsTrigger value="symptoms" className="text-base">
                  <Stethoscope className="h-4 w-4 mr-2" />
                  {language === 'hi' ? 'लक्षण' : 'By Symptom'}
                </TabsTrigger>
                <TabsTrigger value="herbs" className="text-base">
                  <Leaf className="h-4 w-4 mr-2" />
                  {language === 'hi' ? 'जड़ी-बूटियां' : 'By Herb'}
                </TabsTrigger>
              </TabsList>

              {/* Symptoms Tab */}
              <TabsContent value="symptoms" className="space-y-6">
                {/* Category Filter */}
                <div className="flex flex-wrap gap-2 justify-center">
                  {categories.map((cat) => {
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedSymptomCategory(cat.id)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all
                          ${selectedSymptomCategory === cat.id 
                            ? 'bg-primary text-primary-foreground shadow-md' 
                            : 'bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground'
                          }`}
                      >
                        <Icon className="h-4 w-4" />
                        {language === 'hi' ? cat.labelHi : cat.label}
                      </button>
                    );
                  })}
                </div>

                {/* Results Count */}
                <p className="text-center text-sm text-muted-foreground">
                  {language === 'hi' 
                    ? `${filteredSymptoms.length} लक्षण मिले` 
                    : `${filteredSymptoms.length} symptoms found`}
                </p>

                {/* Symptoms Accordion */}
                <div className="max-w-4xl mx-auto">
                  <Accordion type="single" collapsible className="space-y-4">
                    {filteredSymptoms.map(([key, data]) => {
                      const Icon = data.icon;
                      return (
                        <AccordionItem 
                          key={key} 
                          value={key}
                          className="border rounded-xl bg-card shadow-sm overflow-hidden"
                        >
                          <AccordionTrigger className="px-6 py-4 hover:no-underline hover:bg-muted/50">
                            <div className="flex items-center gap-4">
                              <div className="p-2.5 bg-primary/10 rounded-lg">
                                <Icon className="h-5 w-5 text-primary" />
                              </div>
                              <div className="text-left">
                                <h3 className="font-semibold text-foreground text-lg">
                                  {language === 'hi' ? data.symptomHi : data.symptom}
                                </h3>
                                <p className="text-sm text-muted-foreground">
                                  {language === 'hi' ? data.descriptionHi : data.description}
                                </p>
                              </div>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="px-6 pb-6">
                            <div className="space-y-6">
                              {/* Recommended Herbs */}
                              <div>
                                <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                                  <Leaf className="h-4 w-4 text-primary" />
                                  {language === 'hi' ? 'अनुशंसित जड़ी-बूटियां' : 'Recommended Herbs'}
                                </h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                  {data.herbs.map((herbId) => {
                                    const herb = getHerbProfile(herbId);
                                    if (!herb) return null;
                                    return (
                                      <div 
                                        key={herbId}
                                        className="p-4 bg-muted/50 rounded-lg border"
                                      >
                                        <div className="flex items-start justify-between mb-2">
                                          <div>
                                            <p className="font-medium text-foreground">
                                              {language === 'hi' ? herb.nameHi : herb.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground italic">
                                              {herb.botanicalName}
                                            </p>
                                          </div>
                                        </div>
                                        <p className="text-sm text-muted-foreground mb-2">
                                          {language === 'hi' ? herb.descriptionHi.slice(0, 100) : herb.description.slice(0, 100)}...
                                        </p>
                                        <p className="text-xs text-primary">
                                          <span className="font-medium">{language === 'hi' ? 'खुराक: ' : 'Dosage: '}</span>
                                          {language === 'hi' ? herb.dosageHi : herb.dosage}
                                        </p>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Recommended Medicines */}
                              {data.medicines.length > 0 && (
                                <div>
                                  <h4 className="font-medium text-foreground mb-3 flex items-center gap-2">
                                    <Pill className="h-4 w-4 text-accent" />
                                    {language === 'hi' ? 'अनुशंसित औषधियां' : 'Recommended Medicines'}
                                  </h4>
                                  <div className="space-y-2">
                                    {data.medicines.map((medId) => {
                                      const med = getMedicine(medId);
                                      if (!med) return null;
                                      return (
                                        <LocalizedLink
                                          key={medId}
                                          to={`/medicines/${med.id}`}
                                          className="flex items-center justify-between p-3 bg-muted/50 rounded-lg hover:bg-muted transition-colors"
                                        >
                                          <div>
                                            <p className="font-medium text-foreground">{med.name}</p>
                                            <p className="text-xs text-muted-foreground">{med.brand} • {med.form}</p>
                                          </div>
                                          <ChevronRight className="h-4 w-4 text-muted-foreground" />
                                        </LocalizedLink>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      );
                    })}
                  </Accordion>
                </div>
              </TabsContent>

              {/* Herbs Tab */}
              <TabsContent value="herbs" className="space-y-6">
                {/* Category Filter */}
                <div className="flex flex-wrap gap-2 justify-center">
                  {herbCategories.map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedHerbCategory(cat.id)}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all
                        ${selectedHerbCategory === cat.id 
                          ? 'bg-primary text-primary-foreground shadow-md' 
                          : 'bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground'
                        }`}
                    >
                      {language === 'hi' ? cat.labelHi : cat.label}
                    </button>
                  ))}
                </div>

                {/* Results Count */}
                <p className="text-center text-sm text-muted-foreground">
                  {language === 'hi' 
                    ? `${filteredHerbs.length} जड़ी-बूटियां मिलीं` 
                    : `${filteredHerbs.length} herbs found`}
                </p>

                {/* Herb Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl mx-auto">
                  {filteredHerbs.map(([key, herb]) => (
                    <Card key={key} className="overflow-hidden hover:shadow-lg transition-shadow">
                      <CardHeader className="pb-3 bg-gradient-to-br from-primary/5 to-accent/5">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-xl">
                              <LocalizedLink to={`/herbs/${key}`} className="transition-colors hover:text-primary">
                                {language === 'hi' ? herb.nameHi : herb.name}
                              </LocalizedLink>
                            </CardTitle>
                            <p className="text-sm text-muted-foreground italic mt-1">
                              {herb.botanicalName}
                            </p>
                            <p className="text-xs text-primary mt-1">
                              Sanskrit: {herb.sanskrit}
                            </p>
                          </div>
                          <Leaf className="h-8 w-8 text-primary/30" />
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4 space-y-4">
                        <p className="text-sm text-muted-foreground">
                          {language === 'hi' ? herb.descriptionHi : herb.description}
                        </p>

                        {/* Properties */}
                        <div>
                          <h5 className="text-xs font-medium text-muted-foreground mb-2">
                            {language === 'hi' ? 'गुण' : 'Properties'}
                          </h5>
                          <div className="flex flex-wrap gap-1">
                            {(language === 'hi' ? herb.propertiesHi : herb.properties).map((prop, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {prop}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        {/* Uses */}
                        <div>
                          <h5 className="text-xs font-medium text-muted-foreground mb-2">
                            {language === 'hi' ? 'उपयोग' : 'Uses'}
                          </h5>
                          <div className="flex flex-wrap gap-1">
                            {(language === 'hi' ? herb.usesHi : herb.uses).slice(0, 4).map((use, idx) => (
                              <Badge key={idx} variant="outline" className="text-xs">
                                {use}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        {/* Dosage */}
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <h5 className="text-xs font-medium text-foreground mb-1">
                            {language === 'hi' ? 'खुराक' : 'Dosage'}
                          </h5>
                          <p className="text-sm text-muted-foreground">
                            {language === 'hi' ? herb.dosageHi : herb.dosage}
                          </p>
                        </div>

                        {/* Precautions */}
                        <div>
                          <h5 className="text-xs font-medium text-destructive mb-2">
                            {language === 'hi' ? 'सावधानियां' : 'Precautions'}
                          </h5>
                          <ul className="text-xs text-muted-foreground space-y-1">
                            {(language === 'hi' ? herb.precautionsHi : herb.precautions).map((prec, idx) => (
                              <li key={idx} className="flex items-start gap-2">
                                <span className="text-destructive">•</span>
                                {prec}
                              </li>
                            ))}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>

            {/* Empty State */}
            {((activeTab === "symptoms" && filteredSymptoms.length === 0) || 
              (activeTab === "herbs" && filteredHerbs.length === 0)) && (
              <div className="text-center py-12">
                <Search className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-foreground mb-2">
                  {language === 'hi' ? 'कोई परिणाम नहीं मिला' : 'No results found'}
                </h3>
                <p className="text-muted-foreground">
                  {language === 'hi' 
                    ? 'अपनी खोज बदलने का प्रयास करें' 
                    : 'Try adjusting your search or category filter'}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Disclaimer */}
        <section className="py-8 bg-muted/30">
          <div className="container mx-auto px-4">
            <div className="max-w-3xl mx-auto text-center">
              <p className="text-sm text-muted-foreground">
                {language === 'hi' 
                  ? '⚠️ अस्वीकरण: यह जानकारी केवल शैक्षिक उद्देश्यों के लिए है। किसी भी जड़ी-बूटी या औषधि का उपयोग करने से पहले कृपया एक योग्य आयुर्वेदिक चिकित्सक से परामर्श करें।'
                  : '⚠️ Disclaimer: This information is for educational purposes only. Please consult a qualified Ayurvedic practitioner before using any herbs or medicines.'}
              </p>
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default HerbMapping;
