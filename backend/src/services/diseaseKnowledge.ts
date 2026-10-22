/**
 * Plant Disease Knowledge Base
 * Provides verified agronomic details, symptom profiles, and treatment strategies
 * for PlantVillage 38-class computer vision disease detector.
 */

export interface DiseaseInfo {
  displayName: string;
  crop: string;
  isHealthy: boolean;
  description: string;
  symptoms: string[];
  immediate: string[];
  chemical: string[];
  preventive: string[];
}

export const DISEASE_KNOWLEDGE: Record<string, DiseaseInfo> = {
  "Apple___Apple_scab": {
    displayName: "Apple: Apple Scab",
    crop: "Apple",
    isHealthy: false,
    description: "Apple scab is caused by the fungus Venturia inaequalis. It causes olive-green to black velvety spots on leaves and scabby lesions on fruit, leading to premature defoliation and unmarketable fruit.",
    symptoms: [
      "Velvety olive-green to brown spots on leaves",
      "Yellowing and premature leaf drop",
      "Corky, scabby brown lesions on fruits",
      "Deformed or cracked developing apples"
    ],
    immediate: [
      "Prune and burn or bag severely infected twigs",
      "Rake and destroy fallen leaves under the tree canopy",
      "Ensure proper sunlight penetration through pruning"
    ],
    chemical: [
      "Apply myclobutanil or captan fungicide at 7–10 day intervals during wet spring periods",
      "Apply copper sprays at green-tip bud break"
    ],
    preventive: [
      "Plant scab-resistant apple cultivars (e.g., Liberty, Freedom, Enterprise)",
      "Ensure good tree spacing for rapid canopy drying",
      "Avoid overhead sprinkler irrigation"
    ]
  },
  "Apple___Black_rot": {
    displayName: "Apple: Black Rot",
    crop: "Apple",
    isHealthy: false,
    description: "Black rot is caused by the fungus Botryosphaeria obtusa. It affects leaves (frog-eye leaf spot), fruit (firm rot turning black), and creates cankers on tree branches.",
    symptoms: [
      "Small purple flecks on leaves expanding into circular frog-eye spots with light centers",
      "Firm, dark brown to black rot expanding in concentric rings on fruit",
      "Mummified blackened fruits clinging to twigs",
      "Depressed, reddish-brown cankers on bark"
    ],
    immediate: [
      "Prune out dead wood and twigs 15 cm below infected cankers",
      "Remove all mummified apples remaining from the prior season",
      "Disinfect pruning tools with 70% isopropyl alcohol between cuts"
    ],
    chemical: [
      "Apply captan, thiophanate-methyl, or copper fungicides from petal fall through harvest",
      "Follow spray schedule every 10–14 days in rainy conditions"
    ],
    preventive: [
      "Maintain open canopy airflow with annual selective pruning",
      "Avoid bark damage from equipment or mechanical pruning",
      "Promptly discard infected orchard debris"
    ]
  },
  "Apple___Cedar_apple_rust": {
    displayName: "Apple: Cedar Apple Rust",
    crop: "Apple",
    isHealthy: false,
    description: "Cedar apple rust is a fungal disease caused by Gymnosporangium juniperi-virginianae that alternates between apple trees and eastern red cedar / juniper hosts.",
    symptoms: [
      "Bright yellow-orange spots on upper leaf surfaces",
      "Raised orange pustules with black specks on fruit and leaves",
      "Tube-like fungal structures (aecia) on the underside of leaves",
      "Premature defoliation during severe infestations"
    ],
    immediate: [
      "Pick off and dispose of infected leaves on young trees",
      "Inspect nearby windbreaks and remove cedar galls before spring rains",
      "Remove nearby wild juniper or red cedar trees within 300 meters if feasible"
    ],
    chemical: [
      "Apply myclobutanil, propiconazole, or mancozeb at pink bud stage",
      "Repeat applications every 7–10 days until petal fall"
    ],
    preventive: [
      "Choose resistant varieties (e.g., Red Delicious, Liberty, Enterprise)",
      "Separate apple orchards from wild junipers and ornamental cedars"
    ]
  },
  "Apple___healthy": {
    displayName: "Apple: Healthy Foliage",
    crop: "Apple",
    isHealthy: true,
    description: "The apple foliage is vibrant, vigorous, and free from pathogenic lesions or severe pest defoliation.",
    symptoms: [
      "Uniform green leaves without spots or chlorosis",
      "Vigorous shoot growth and strong petioles",
      "Clean leaf undersides without pustules or webs"
    ],
    immediate: [
      "No corrective treatment needed",
      "Maintain standard orchard monitoring once weekly"
    ],
    chemical: [],
    preventive: [
      "Continue balanced N-P-K fertilization and seasonal irrigation",
      "Apply dormant horticultural oil in late winter for pest prevention"
    ]
  },
  "Blueberry___healthy": {
    displayName: "Blueberry: Healthy Foliage",
    crop: "Blueberry",
    isHealthy: true,
    description: "Vigorous blueberry bush displaying clean foliage, good shoot development, and no indicators of fungal scorch or root rot.",
    symptoms: [
      "Dark green, glossy leaves without marginal burn",
      "Healthy vegetative shoot extension",
      "Normal bud formation"
    ],
    immediate: [
      "No corrective treatment needed",
      "Check soil pH occasionally to maintain acidity"
    ],
    chemical: [],
    preventive: [
      "Maintain acidic soil pH between 4.5 and 5.2",
      "Mulch with pine bark or pine needles to retain root moisture"
    ]
  },
  "Cherry_(including_sour)___Powdery_mildew": {
    displayName: "Cherry: Powdery Mildew",
    crop: "Cherry",
    isHealthy: false,
    description: "Caused by Podosphaera clandestina, cherry powdery mildew creates a white powdery fungal coating on leaves and young stems, distorting leaf margins and reducing vigor.",
    symptoms: [
      "White powdery fungal patches on new leaves and shoot tips",
      "Upward curling and blistering of terminal leaves",
      "Stunted young shoot growth",
      "Russeting or discoloration on developing cherries"
    ],
    immediate: [
      "Prune back severely mildewed shoot tips (flag shoots)",
      "Improve air movement by thinning crowded inner branches",
      "Avoid overhead misting or evening irrigation"
    ],
    chemical: [
      "Apply wettable sulphur, potassium bicarbonate, or myclobutanil fungicide",
      "Rotate fungicide classes to prevent resistance"
    ],
    preventive: [
      "Ensure proper tree spacing and sunlight access",
      "Avoid excessive nitrogen fertilization that promotes lush, susceptible growth"
    ]
  },
  "Cherry_(including_sour)___healthy": {
    displayName: "Cherry: Healthy Foliage",
    crop: "Cherry",
    isHealthy: true,
    description: "Cherry leaves and branches are healthy, showing consistent green pigmentation and absence of fungal mildew or bacterial cankers.",
    symptoms: [
      "Deep green, well-expanded leaves",
      "Clean bark free from gummosis",
      "Uniform seasonal foliage"
    ],
    immediate: [
      "No chemical action required",
      "Regular weekly scouting"
    ],
    chemical: [],
    preventive: [
      "Prune during dry dormant season to prevent bacterial canker entry",
      "Maintain balanced soil moisture during fruit set"
    ]
  },
  "Corn_(maize)___Cercospora_leaf_spot Gray_leaf_spot": {
    displayName: "Corn (Maize): Gray Leaf Spot",
    crop: "Corn",
    isHealthy: false,
    description: "Gray leaf spot (GLS) is caused by Cercospora zeae-maydis. It is a major foliar disease of maize characterized by rectangular lesions that follow leaf veins, cutting off photosynthesis.",
    symptoms: [
      "Tan to gray rectangular lesions strictly bounded by leaf veins",
      "Lesions running parallel to veins (1–5 cm long)",
      "Extensive leaf blighting and premature stalk senescence",
      "Stalk lodging and reduced grain filling"
    ],
    immediate: [
      "Assess disease progression relative to silking stage",
      "Avoid overhead irrigation during humid afternoon hours"
    ],
    chemical: [
      "Apply strobilurin (azoxystrobin) or triazole (propiconazole) fungicide at early tassel (VT to R1 stage)",
      "Spray when lesions appear on the third leaf below the ear before tasseling"
    ],
    preventive: [
      "Plant GLS-resistant corn hybrids",
      "Rotate with non-grass crops such as soybeans or legumes for 1–2 years",
      "Tillage management to bury crop residue where fungus overwintered"
    ]
  },
  "Corn_(maize)___Common_rust_": {
    displayName: "Corn (Maize): Common Rust",
    crop: "Corn",
    isHealthy: false,
    description: "Caused by Puccinia sorghi, common rust produces powdery cinnamon-brown to dark brown pustules on both leaf surfaces, often in humid, cooler conditions.",
    symptoms: [
      "Oval to elongate cinnamon-brown pustules scattered across both leaf surfaces",
      "Pustules rupture epidermal tissue, releasing powdery spores",
      "Yellow halos surrounding aging pustules",
      "Severe chlorosis and leaf death under heavy infection pressure"
    ],
    immediate: [
      "Scout lower and middle canopy leaves weekly during cool wet spells",
      "Prioritize fungicide timing before disease reaches the ear leaf"
    ],
    chemical: [
      "Apply pyraclostrobin, azoxystrobin, or propiconazole fungicide if pustules exceed threshold before blister stage",
      "Follow product label safety intervals for corn"
    ],
    preventive: [
      "Plant rust-resistant corn varieties",
      "Adjust planting dates to avoid peak spore migration windows"
    ]
  },
  "Corn_(maize)___Northern_Leaf_Blight": {
    displayName: "Corn (Maize): Northern Corn Leaf Blight",
    crop: "Corn",
    isHealthy: false,
    description: "Northern corn leaf blight (NCLB), caused by Exserohilum turcicum, causes large cigar-shaped grayish-green to tan lesions that can devastate the photosynthetic area.",
    symptoms: [
      "Long, elliptical, cigar-shaped lesions (2.5–15 cm in length)",
      "Lesions grayish-green initially, turning tan and necrotic",
      "Dark fungal spores visible in lesions during humid periods",
      "Extensive leaf desiccation mimicking frost damage"
    ],
    immediate: [
      "Inspect ear leaves and leaves above the ear during V8 to R2 growth stages",
      "Avoid field operations when foliage is wet to prevent spore dissemination"
    ],
    chemical: [
      "Apply strobilurin or triazole fungicides (e.g., Headline AMP, Trivapro) at silking if threshold is met",
      "Ensure thorough canopy coverage with high-pressure sprayers"
    ],
    preventive: [
      "Select hybrids with high polygenic NCLB resistance",
      "Practice crop rotation to decrease inoculum survival in soil residue",
      "Perform residue shredding or tillage in heavily infested fields"
    ]
  },
  "Corn_(maize)___healthy": {
    displayName: "Corn (Maize): Healthy Crop",
    crop: "Corn",
    isHealthy: true,
    description: "Maize plant shows dark green, vigorous leaves without fungal lesions, rust pustules, or nutrient deficiency striping.",
    symptoms: [
      "Broad, uniform dark green leaves",
      "Strong erect stalk without lodging",
      "Clean ear leaf and silks"
    ],
    immediate: [
      "No disease intervention needed",
      "Monitor nitrogen and water requirements during tasseling"
    ],
    chemical: [],
    preventive: [
      "Maintain side-dress nitrogen fertilization",
      "Scout weekly for fall armyworm and ear borers"
    ]
  },
  "Grape___Black_rot": {
    displayName: "Grape: Black Rot",
    crop: "Grape",
    isHealthy: false,
    description: "Caused by Guignardia bidwellii, black rot causes small reddish-brown leaf spots with black fruiting bodies, followed by shriveling of grapes into hard, black, wrinkled mummies.",
    symptoms: [
      "Circular reddish-brown leaf spots with dark margins and tiny black pycnidia",
      "Sunken purple-black cankers on young shoots and petioles",
      "Berry infection starting as light brown spot rapidly engulfing the grape",
      "Grapes shriveling into hard, wrinkled black 'mummies' that cling to clusters"
    ],
    immediate: [
      "Prune out and destroy mummified grape clusters and infected canes",
      "Tuck shoots into trellis wires to improve air movement and reduce drying time"
    ],
    chemical: [
      "Apply mancozeb, captan, or myclobutanil every 10–14 days from early bud break to post-bloom",
      "Critical protection window is from early bloom until 4 weeks after bloom"
    ],
    preventive: [
      "Canopy management: leaf pulling in the fruit zone to increase air circulation",
      "Sanitize vineyard by removing all dried fruit mummies before spring bud break"
    ]
  },
  "Grape___Esca_(Black_Measles)": {
    displayName: "Grape: Esca (Black Measles)",
    crop: "Grape",
    isHealthy: false,
    description: "Esca is a complex trunk disease caused by a combination of wood-decay fungi (Phaeomoniella chlamydospora, Phaeoacremonium minimum, and Fomitiporia). It causes 'tiger-stripe' leaves and measles-like spots on berries.",
    symptoms: [
      "'Tiger-stripe' chlorosis: necrotic brown patches bordered by yellow/red bands between veins",
      "Dark brown or purple spots ('measles') sprinkled on grape skins",
      "Sudden apoplexy (complete vine wilting and collapse during hot periods)",
      "Spongy white or yellow heart rot in cross-sections of woody trunk"
    ],
    immediate: [
      "Mark symptomatic vines for remedial surgery or removal during winter",
      "Prune dead cordons back to clean white wood"
    ],
    chemical: [
      "No curative systemic chemical exists for active heart rot",
      "Protect pruning wounds immediately with biocontrol pastes (Trichoderma) or thiophanate-methyl"
    ],
    preventive: [
      "Avoid pruning during wet periods or rain events",
      "Delay pruning until late winter when wound susceptibility is lower",
      "Disinfect pruning shears regularly with alcohol or bleach"
    ]
  },
  "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)": {
    displayName: "Grape: Leaf Blight (Isariopsis Spot)",
    crop: "Grape",
    isHealthy: false,
    description: "Leaf blight caused by Pseudocercospora cladosporioides produces irregular brown necrotic patches on grapevine foliage, leading to premature leaf drop and poor sugar accumulation.",
    symptoms: [
      "Irregular brown necrotic lesions on older leaves",
      "Faint yellow halos surrounding darkening lesions",
      "Leaf curling and premature leaf drop in late summer",
      "Stunted vine vigor and delayed berry ripening"
    ],
    immediate: [
      "Prune crowded foliage to improve air circulation and speed leaf drying",
      "Avoid overhead sprinkler irrigation"
    ],
    chemical: [
      "Apply copper oxychloride, mancozeb, or tebuconazole upon early symptom detection",
      "Ensure thorough spray penetration into interior vine canopy"
    ],
    preventive: [
      "Maintain open vine training systems (VSP or Lyre)",
      "Collect and compost or bury fallen autumn grape leaves"
    ]
  },
  "Grape___healthy": {
    displayName: "Grape: Healthy Vineyard Foliage",
    crop: "Grape",
    isHealthy: true,
    description: "Grapevine foliage shows lush green leaves with clean lobes and petioles, free from fungal spots or powdery mildew.",
    symptoms: [
      "Evenly green, supple leaves across the canopy",
      "Clean berry clusters without russeting or mummies",
      "Vigorous shoot growth"
    ],
    immediate: [
      "No corrective treatment needed",
      "Maintain shoot positioning and canopy training"
    ],
    chemical: [],
    preventive: [
      "Perform shoot positioning and leaf pulling around fruit zone",
      "Monitor for powdery mildew and downy mildew after rain events"
    ]
  },
  "Orange___Haunglongbing_(Citrus_greening)": {
    displayName: "Orange: Citrus Greening (Huanglongbing)",
    crop: "Citrus/Orange",
    isHealthy: false,
    description: "Citrus greening (Huanglongbing / HLB) is a devastating, incurable bacterial disease caused by Candidatus Liberibacter asiaticus, transmitted by the Asian citrus psyllid (Diaphorina citri).",
    symptoms: [
      "Asymmetrical blotchy mottle chlorosis on leaves (crossing leaf veins)",
      "Yellow shoots ('yellow dragon') standing out in green canopy",
      "Small, lopsided fruit that stays green at the blossom end",
      "Bitter, unpalatable juice and aborted dark seeds in fruit",
      "Twig dieback and rapid decline of overall tree vigor"
    ],
    immediate: [
      "Report suspected cases to local agricultural extension or plant authority",
      "Carefully prune out infected branches or remove severely infected tree to protect neighboring groves",
      "Control Asian citrus psyllids immediately to halt vector transmission"
    ],
    chemical: [
      "Apply systemic insecticides (imidacloprid, thiamethoxam) to suppress psyllid populations",
      "Foliar micronutrient sprays (zinc, manganese, iron) to support temporary tree tolerance"
    ],
    preventive: [
      "Plant only certified disease-free nursery stock from certified enclosed screenhouses",
      "Establish psyllid-free buffer zones around citrus groves",
      "Deploy yellow sticky cards to monitor psyllid populations"
    ]
  },
  "Peach___Bacterial_spot": {
    displayName: "Peach: Bacterial Spot",
    crop: "Peach",
    isHealthy: false,
    description: "Caused by Xanthomonas arboricola pv. pruni, bacterial spot affects leaves, twigs, and fruit of stone fruits, creating angular shot-hole lesions and pitted fruit surfaces.",
    symptoms: [
      "Small, angular, water-soaked spots on leaves turning purple-brown",
      "Center of leaf spots falling out, giving a 'shot-hole' appearance",
      "Yellowing of leaf tips followed by heavy early defoliation",
      "Sunken, dark circular spots on peach skin that crack open into deep pits"
    ],
    immediate: [
      "Avoid applying overhead irrigation or working in the orchard when wet",
      "Prune out infected spring cankers on twigs"
    ],
    chemical: [
      "Apply copper sprays at dormant and green-tip stages",
      "Use oxytetracycline or low-rate copper during growing season to minimize phytotoxicity"
    ],
    preventive: [
      "Plant resistant peach varieties (e.g., Bellaire, Cresthaven, Harrow Diamond)",
      "Establish windbreaks to reduce windblown sand abrasions that permit bacterial entry"
    ]
  },
  "Peach___healthy": {
    displayName: "Peach: Healthy Foliage",
    crop: "Peach",
    isHealthy: true,
    description: "Stone fruit foliage is vibrant green, without shot-hole punctures, leaf curl distortion, or bacterial gumming.",
    symptoms: [
      "Smooth, elongated green leaves with clean margins",
      "No gumming on twigs or petioles",
      "Normal fruit development without cracks or lesions"
    ],
    immediate: [
      "No disease treatment required",
      "Maintain seasonal thinning and pruning"
    ],
    chemical: [],
    preventive: [
      "Apply preventive dormant copper spray before bud swell against peach leaf curl",
      "Ensure well-drained orchard soil"
    ]
  },
  "Pepper,_bell___Bacterial_spot": {
    displayName: "Bell Pepper: Bacterial Spot",
    crop: "Bell Pepper",
    isHealthy: false,
    description: "Caused by Xanthomonas euvesicatoria, bacterial spot produces small water-soaked lesions that turn necrotic, causing heavy leaf drop and blister-like scabs on peppers.",
    symptoms: [
      "Small, circular, water-soaked spots on leaves turning dark brown with yellow halos",
      "Severe premature defoliation exposing peppers to sunscald",
      "Raised, rough, blister-like brown spots on bell pepper skins",
      "Stunted fruit and reduced market yield"
    ],
    immediate: [
      "Remove and bag heavily infected plants immediately",
      "Sterilize garden stakes, trellises, and tools with 10% bleach solution",
      "Cease all overhead watering; convert to soil-level drip lines"
    ],
    chemical: [
      "Apply copper bactericide combined with mancozeb weekly during warm wet spells",
      "Apply biological bactericide (Bacillus subtilis) at initial bloom"
    ],
    preventive: [
      "Use certified pathogen-free pepper seed or hot-water treated seeds",
      "Choose varieties with hypersensitive resistance to races 1–5",
      "Practice 3-year crop rotation away from solanaceous plants (tomatoes, peppers, potatoes)"
    ]
  },
  "Pepper,_bell___healthy": {
    displayName: "Bell Pepper: Healthy Plant",
    crop: "Bell Pepper",
    isHealthy: true,
    description: "Vibrant bell pepper foliage showing deep green leaves, sturdy branching, and no bacterial spots or viral mosaic patterns.",
    symptoms: [
      "Uniform glossy dark-green leaves",
      "Strong branching and flower set",
      "Absence of chlorosis, stippling, or defoliation"
    ],
    immediate: [
      "No disease intervention needed",
      "Maintain consistent moisture to prevent blossom end rot"
    ],
    chemical: [],
    preventive: [
      "Mulch soil to retain moisture and prevent soil splash",
      "Maintain balanced calcium and magnesium soil nutrition"
    ]
  },
  "Potato___Early_blight": {
    displayName: "Potato: Early Blight",
    crop: "Potato",
    isHealthy: false,
    description: "Caused by Alternaria solani, early blight targets older potato leaves, creating dark brown concentric target-board rings that reduce photosynthetic area and tuber yield.",
    symptoms: [
      "Circular to angular dark brown/black spots on older lower leaves",
      "Concentric rings inside lesions producing a 'target board' pattern",
      "Yellow chlorotic halos surrounding expanding lesions",
      "Dry, brittle leaves dying and hanging down along the stem"
    ],
    immediate: [
      "Remove lower infected leaves touching the soil surface",
      "Irrigate early in the morning so potato foliage dries quickly in the sun"
    ],
    chemical: [
      "Apply chlorothalonil, mancozeb, or azoxystrobin fungicide at early symptom emergence",
      "Repeat every 7–10 days if conditions remain warm (24–29°C) and humid"
    ],
    preventive: [
      "Plant certified disease-free seed tubers",
      "Maintain adequate potassium and nitrogen fertility to avoid plant stress",
      "Rotate crops away from potatoes and tomatoes for at least 3 years"
    ]
  },
  "Potato___Late_blight": {
    displayName: "Potato: Late Blight",
    crop: "Potato",
    isHealthy: false,
    description: "Caused by the oomycete Phytophthora infestans (the historical Irish potato famine pathogen), late blight spreads rapidly in cool, wet weather, rotting leaves, stems, and tubers.",
    symptoms: [
      "Pale green to dark water-soaked lesions that rapidly expand and turn purplish-black",
      "White fuzzy mildew mold visible on the underside of leaves in humid conditions",
      "Water-soaked blackening of stems causing entire plant collapse",
      "Brown to purplish sunken rot on tuber skin with granular reddish-brown rot inside"
    ],
    immediate: [
      "Immediately destroy and bury heavily infected potato vines to stop spore dispersal",
      "Do NOT harvest wet tubers during an active late blight outbreak",
      "Kill potato foliage with a vine desiccator 2 weeks before harvesting tubers"
    ],
    chemical: [
      "Apply systemic late blight fungicides: metalaxyl-M, cymoxanil, mandipropamid, or cyazofamid",
      "Apply protective contact fungicides (chlorothalonil, mancozeb) on surrounding healthy plants"
    ],
    preventive: [
      "Plant resistant potato cultivars (e.g., Sarpo Mira, Defender, Kennebec)",
      "Eliminate cull potato piles and volunteer potatoes near fields",
      "Scout fields daily during cool, foggy, or rainy weather"
    ]
  },
  "Potato___healthy": {
    displayName: "Potato: Healthy Crop",
    crop: "Potato",
    isHealthy: true,
    description: "Potato foliage is lush and green with robust stems and no evidence of water-soaked lesions, target rings, or fungal sporulation.",
    symptoms: [
      "Vigorous green compound leaves without spots",
      "Erect stems with healthy turgor pressure",
      "Strong canopy closure"
    ],
    immediate: [
      "No chemical treatment required",
      "Maintain hilling around base of plants"
    ],
    chemical: [],
    preventive: [
      "Hill soil around potato bases to protect shallow tubers from greening and spores",
      "Monitor weather alerts for late blight infection periods"
    ]
  },
  "Raspberry___healthy": {
    displayName: "Raspberry: Healthy Cane Foliage",
    crop: "Raspberry",
    isHealthy: true,
    description: "Raspberry primocanes and floricanes show clean, serrated green leaves with no cane blight lesions or fungal rust.",
    symptoms: [
      "Clean trifoliate green leaves with pale undersides",
      "Healthy canes free of dark lesions or oozing cankers",
      "Strong flower cluster development"
    ],
    immediate: [
      "No corrective treatment needed",
      "Ensure proper trellis support"
    ],
    chemical: [],
    preventive: [
      "Prune spent floricanes to the ground immediately after harvest",
      "Maintain open cane spacing to enhance airflow"
    ]
  },
  "Soybean___healthy": {
    displayName: "Soybean: Healthy Foliage",
    crop: "Soybean",
    isHealthy: true,
    description: "Soybean canopy displays uniform, trifoliate dark-green leaves without bacterial pustules, frogeye leaf spots, or sudden death syndrome.",
    symptoms: [
      "Intact, vibrant trifoliate leaves",
      "Even node spacing and normal pod filling",
      "No interveinal necrosis or root discolouration"
    ],
    immediate: [
      "No treatment required",
      "Maintain seasonal weed and insect scouting"
    ],
    chemical: [],
    preventive: [
      "Practice crop rotation with maize or sorghum",
      "Inoculate seeds with Rhizobium bacteria at planting"
    ]
  },
  "Squash___Powdery_mildew": {
    displayName: "Squash: Powdery Mildew",
    crop: "Squash/Cucurbits",
    isHealthy: false,
    description: "Caused by Podosphaera xanthii, powdery mildew creates talcum-like white fungal powdery patches across squash leaves, causing premature drying, sunscald on fruit, and reduced harvest.",
    symptoms: [
      "White, talcum-powder-like spots on upper and lower leaf surfaces",
      "Powdery patches merging to cover entire leaves and petioles",
      "Leaves turning yellow, then brown and papery-crisp",
      "Premature foliage collapse exposing fruit to sunscald"
    ],
    immediate: [
      "Remove and dispose of severely coated older leaves at the base",
      "Avoid handling dry mildewed plants in windy conditions"
    ],
    chemical: [
      "Apply potassium bicarbonate, neem oil, or sulfur-based sprays at first appearance",
      "Use trifloxystrobin, myclobutanil, or quinoxyfen for heavy commercial infestations"
    ],
    preventive: [
      "Plant powdery mildew-resistant squash varieties (look for PMR label)",
      "Space plants generously to promote rapid air drying between leaves",
      "Avoid excessive nitrogen fertilizers that drive susceptible flush growth"
    ]
  },
  "Strawberry___Leaf_scorch": {
    displayName: "Strawberry: Leaf Scorch",
    crop: "Strawberry",
    isHealthy: false,
    description: "Caused by the fungus Diplocarpon earlianum, leaf scorch produces numerous small purplish spots on upper leaf surfaces that merge, giving the strawberry bed a scorched, burnt appearance.",
    symptoms: [
      "Irregular dark purple to reddish blotches on upper leaf surfaces",
      "Centers of spots darkening without forming light gray centers",
      "Leaf margins curling upward and drying to a reddish-brown scorch",
      "Infected flower stalks and fruit caps turning brown and dying"
    ],
    immediate: [
      "Remove and destroy severely scorched foliage after harvest renovation",
      "Switch from overhead sprinkling to drip tape under plastic mulch"
    ],
    chemical: [
      "Apply captan, thiram, or copper-based fungicide at 10–14 day intervals",
      "Begin applications in early spring when new leaf growth emerges"
    ],
    preventive: [
      "Plant certified disease-free strawberry runners",
      "Renovate beds by mowing and raking old leaves immediately following harvest",
      "Ensure strawberry rows are narrow (30–45 cm) for excellent air circulation"
    ]
  },
  "Strawberry___healthy": {
    displayName: "Strawberry: Healthy Plant",
    crop: "Strawberry",
    isHealthy: true,
    description: "Strawberry plants are compact and vigorous with deep green trifoliate leaves, healthy crowns, and clean flower trusses.",
    symptoms: [
      "Deep green glossy leaflets without purple lesions",
      "Healthy white flower petals and clean calyxes",
      "Strong crown vigor"
    ],
    immediate: [
      "No chemical spray required",
      "Keep fruit off bare soil using straw mulch"
    ],
    chemical: [],
    preventive: [
      "Apply clean straw or plastic mulch to keep fruit clean",
      "Maintain consistent drip watering during flowering and berry swell"
    ]
  },
  "Tomato___Bacterial_spot": {
    displayName: "Tomato: Bacterial Spot",
    crop: "Tomato",
    isHealthy: false,
    description: "Caused by Xanthomonas species, bacterial spot produces small water-soaked lesions that turn dark brown with yellow halos, leading to severe defoliation and blistered scabs on green tomatoes.",
    symptoms: [
      "Small, dark, greasy water-soaked spots on leaves (1–3 mm)",
      "Spots turn brown to black with yellow halos and angular margins",
      "Leaves turn yellow and drop prematurely, leaving fruit exposed to sunscald",
      "Raised black pimple-like scabs on fruit with halo rings"
    ],
    immediate: [
      "Prune lower infected branches when foliage is completely dry",
      "Disinfect garden shears and stakes with 70% alcohol or 10% bleach",
      "Avoid touching or working among wet tomato plants"
    ],
    chemical: [
      "Apply copper hydroxide + mancozeb tank mix every 7–10 days",
      "Apply Actigard (acibenzolar-S-methyl) as a systemic acquired resistance inducer"
    ],
    preventive: [
      "Use certified disease-free or hot-water treated seeds",
      "Rotate crops away from tomatoes, peppers, and eggplants for 2–3 years",
      "Use drip irrigation instead of overhead sprinklers"
    ]
  },
  "Tomato___Early_blight": {
    displayName: "Tomato: Early Blight",
    crop: "Tomato",
    isHealthy: false,
    description: "Caused by the fungus Alternaria solani, early blight produces dark brown target-shaped lesions on older leaves, progressing upward and causing severe defoliation and collar rot on stems.",
    symptoms: [
      "Dark brown to black spots with distinct concentric rings ('target board' effect)",
      "Yellow chlorotic tissue surrounding expanding lesions",
      "Defoliation starting at the base of the plant and moving upward",
      "Sunken, leathery dark lesions on stems near soil line (collar rot)"
    ],
    immediate: [
      "Remove and dispose of all infected lower leaves up to 30–45 cm from soil",
      "Apply organic mulch (straw, compost, plastic) around base to stop soil splash",
      "Stake and prune indeterminate tomatoes for maximum vertical airflow"
    ],
    chemical: [
      "Apply chlorothalonil, mancozeb, or azoxystrobin fungicide at first detection",
      "Apply copper fungicide or Bacillus amyloliquefaciens for organic management"
    ],
    preventive: [
      "Maintain a 3-year crop rotation with non-solanaceous crops",
      "Plant resistant tomato cultivars (e.g., Mountain Supreme, Defiant PHR, Iron Lady)",
      "Always use drip irrigation at soil level"
    ]
  },
  "Tomato___Late_blight": {
    displayName: "Tomato: Late Blight",
    crop: "Tomato",
    isHealthy: false,
    description: "Caused by Phytophthora infestans, tomato late blight is a rapidly destructive water-mold disease that causes large dark water-soaked blotches on leaves and greasy brown rot on fruit in cool, humid weather.",
    symptoms: [
      "Large, irregular water-soaked pale green blotches turning greasy brown/black",
      "Delicate white fuzzy fungal sporulation on leaf undersides in humid conditions",
      "Blackened stem lesions causing branches to collapse suddenly",
      "Firm, dark brown, leathery greasy rot expanding across tomato fruits"
    ],
    immediate: [
      "Immediately cut and bag infected plants in garbage bags; do NOT compost",
      "Keep remaining healthy plants as dry and well-ventilated as possible",
      "Do not save seeds from infected fruit"
    ],
    chemical: [
      "Apply targeted late blight fungicides: metalaxyl-M, mandipropamid, or cymoxanil",
      "Apply preventive contact fungicides (chlorothalonil or copper) to unaffected foliage"
    ],
    preventive: [
      "Choose late-blight resistant varieties (e.g., Plum Regal, Defiant, Mountain Magic)",
      "Space plants generously to promote rapid drying",
      "Destroy all volunteer tomato and potato plants in spring"
    ]
  },
  "Tomato___Leaf_Mold": {
    displayName: "Tomato: Leaf Mold",
    crop: "Tomato",
    isHealthy: false,
    description: "Caused by Passalora fulva, tomato leaf mold flourishes in high humidity greenhouses and polyhouses, producing pale yellow spots on upper leaf surfaces and olive-brown velvety mold on undersides.",
    symptoms: [
      "Pale green to yellow spots with indistinct margins on upper leaf surfaces",
      "Olive-green to brown velvety mold layer on the corresponding leaf undersides",
      "Infected leaves wither, roll up, turn brown, and drop prematurely",
      "Disease moves from lower leaves upward through the canopy"
    ],
    immediate: [
      "Immediately increase greenhouse or polyhouse ventilation with exhaust fans",
      "Keep relative humidity below 85% at all times",
      "Remove lower affected leaves to increase canopy airflow"
    ],
    chemical: [
      "Apply chlorothalonil, copper sulfate, or mancozeb fungicide",
      "Apply bio-fungicides containing Bacillus subtilis or Trichoderma"
    ],
    preventive: [
      "Plant leaf-mold resistant tomato hybrids with Cf resistance genes",
      "Space greenhouse plants generously and prune suckers regularly",
      "Avoid overhead irrigation and wet floors in enclosed structures"
    ]
  },
  "Tomato___Septoria_leaf_spot": {
    displayName: "Tomato: Septoria Leaf Spot",
    crop: "Tomato",
    isHealthy: false,
    description: "Caused by Septoria lycopersici, this fungal leaf disease produces numerous small circular spots with dark brown margins and light gray/tan centers dotted with tiny black fruiting specks.",
    symptoms: [
      "Numerous small (2–4 mm) circular spots with dark margins and light gray centers",
      "Tiny black specks (pycnidia) clearly visible in the center of mature spots",
      "Leaves turn completely yellow, wither, and drop off in large numbers",
      "Severe lower canopy defoliation while fruit remains unaffected directly"
    ],
    immediate: [
      "Pinch off all infected lower leaves and dispose of in household waste",
      "Add a 5–7 cm layer of clean straw mulch around the base of the tomato vines",
      "Never water overhead; water gently at soil level"
    ],
    chemical: [
      "Apply mancozeb, chlorothalonil, or copper fungicide every 7–10 days",
      "Begin sprays immediately when the first spots are noticed on lower foliage"
    ],
    preventive: [
      "Stake or cage tomatoes off the ground to minimize rain-splash transfer",
      "Rotate garden plots away from solanaceous crops for 3 seasons",
      "Thoroughly clean up and till or remove tomato crop debris after frost"
    ]
  },
  "Tomato___Spider_mites Two-spotted_spider_mite": {
    displayName: "Tomato: Two-Spotted Spider Mite Infestation",
    crop: "Tomato",
    isHealthy: false,
    description: "Two-spotted spider mites (Tetranychus urticae) pierce leaf cells and suck sap, causing yellow stippling, bronze discoloration, and fine silken webbing across shoots in hot, dry conditions.",
    symptoms: [
      "Fine yellow or white stippling dots across upper leaf surfaces",
      "Leaves becoming bronzed, yellowed, and dry like parchment paper",
      "Fine silken webbing stretching across leaf undersides and branch tips",
      "Tiny moving red, green, or yellow dots visible under hand lens"
    ],
    immediate: [
      "Spray foliage with a strong jet of water to knock mites and webs off leaves",
      "Prune and discard heavily webbed terminal shoots",
      "Avoid drought stress by maintaining adequate soil moisture"
    ],
    chemical: [
      "Apply insecticidal soap, potassium salts of fatty acids, or horticultural neem oil",
      "For severe commercial infestations, apply targeted miticides: abamectin or bifenazate"
    ],
    preventive: [
      "Release biological control agents: predatory mites (Phytoseiulus persimilis)",
      "Dampen greenhouse aisles during hot spells to maintain higher humidity",
      "Avoid broad-spectrum pyrethroid insecticides that destroy natural mite predators"
    ]
  },
  "Tomato___Target_Spot": {
    displayName: "Tomato: Target Spot",
    crop: "Tomato",
    isHealthy: false,
    description: "Caused by Corynespora cassiicola, target spot produces small brown pinpoint lesions that expand into circular brown spots with faint concentric rings and yellow halos.",
    symptoms: [
      "Brown circular lesions with subtle concentric rings and yellow halos",
      "Lesions on stems and petioles appearing sunken and dark",
      "Cracking and sunken dark brown spots on tomato fruit with velvet centers",
      "Extensive leaf yellowing and blighting under warm, humid conditions"
    ],
    immediate: [
      "Prune lower suckers and crowded leaves to facilitate rapid drying",
      "Keep plant foliage dry by watering early with drip emitters"
    ],
    chemical: [
      "Apply azoxystrobin, difenoconazole, or propiconazole fungicide",
      "Apply copper sprays in conjunction with mancozeb for broad protection"
    ],
    preventive: [
      "Ensure wide plant spacing (at least 60 cm between tomato plants)",
      "Stake plants to keep vines elevated away from wet soil",
      "Practice 3-year crop rotation with non-host crops (corn, brassicas)"
    ]
  },
  "Tomato___Tomato_Yellow_Leaf_Curl_Virus": {
    displayName: "Tomato: Yellow Leaf Curl Virus (TYLCV)",
    crop: "Tomato",
    isHealthy: false,
    description: "TYLCV is a devastating begomovirus transmitted by silverleaf whiteflies (Bemisia tabaci). It stunts plants, curls leaves upward like cups, and halts flower and fruit set.",
    symptoms: [
      "Severe upward curling and cupping of leaflets",
      "Interveinal yellowing (chlorosis) and reduced leaflet size",
      "Bushy, stunted plant architecture with shortened internodes",
      "Flower drop (abscission) resulting in drastically reduced or zero fruit set"
    ],
    immediate: [
      "Immediately remove and bag infected plants to prevent whiteflies from vectoring virus to others",
      "Deploy yellow sticky insect cards throughout the garden or polyhouse",
      "Spray whiteflies on leaf undersides with insecticidal soap or neem oil"
    ],
    chemical: [
      "No chemical can cure viral infections once present inside plant tissues",
      "Control whitefly insect vectors with systemic insecticides (imidacloprid, acetamiprid)"
    ],
    preventive: [
      "Plant TYLCV-resistant tomato cultivars (e.g., Tygress, Albaron, Camaro, Charger)",
      "Use silver reflective mulches to repel whitefly landings",
      "Cover young seedbeds with fine 50-mesh insect screens"
    ]
  },
  "Tomato___Tomato_mosaic_virus": {
    displayName: "Tomato: Tomato Mosaic Virus (ToMV)",
    crop: "Tomato",
    isHealthy: false,
    description: "Tomato mosaic virus is an extremely stable and contagious tobamovirus that causes mottled green mosaic patterns on leaves, leaf distortion (shoestring effect), and internal browning of fruit.",
    symptoms: [
      "Mottled light and dark green mosaic patterns on leaves",
      "Leaf distortion, curling, and narrowing into slender 'shoestring' shapes",
      "Stunted growth with bronze patches under intense sunlight",
      "Uneven fruit ripening and internal brown necrotic streaks in fruit walls"
    ],
    immediate: [
      "Carefully pull up and destroy infected plants; do NOT compost",
      "Wash hands with soapy water and disinfect all pruning tools with 20% non-fat milk solution or 10% bleach",
      "Do not smoke or handle tobacco products near tomato plants (tobacco can carry the virus)"
    ],
    chemical: [
      "No chemical cure exists for viral plant infections",
      "Focus entirely on vector sanitation and rogueing infected plants"
    ],
    preventive: [
      "Select certified virus-resistant varieties (look for 'ToMV' or 'TMV' on seed packets)",
      "Soak tomato seeds in 10% trisodium phosphate (TSP) solution before planting",
      "Wash tools frequently between greenhouse rows"
    ]
  },
  "Tomato___healthy": {
    displayName: "Tomato: Healthy Plant",
    crop: "Tomato",
    isHealthy: true,
    description: "The tomato foliage is dark green, turgid, and completely free from fungal blights, bacterial spots, or viral mosaic deformities.",
    symptoms: [
      "Dark green, fragrant, healthy compound leaves",
      "Strong erect vines with abundant flower clusters",
      "Clean stems free of cankers or collar rot"
    ],
    immediate: [
      "No corrective treatment needed",
      "Maintain consistent soil moisture to prevent blossom end rot"
    ],
    chemical: [],
    preventive: [
      "Support heavy vines with stakes, trellises, or cages",
      "Mulch soil to regulate root temperatures and avoid water fluctuations",
      "Scout lower leaves weekly for early signs of fungal blight"
    ]
  }
};

/**
 * Format raw model disease label into a human-friendly title.
 * e.g., "Tomato___Early_blight" -> "Tomato: Early Blight"
 */
export function formatDiseaseName(raw: string): string {
  if (DISEASE_KNOWLEDGE[raw]) {
    return DISEASE_KNOWLEDGE[raw].displayName;
  }

  // Fallback programmatic parser
  const parts = raw.split('___');
  if (parts.length === 2) {
    const crop = parts[0].replace(/_/g, ' ').replace(/\(maize\)/i, '(Maize)').trim();
    let disease = parts[1].replace(/_/g, ' ').trim();
    if (disease.toLowerCase() === 'healthy') {
      return `${crop} (Healthy)`;
    }
    return `${crop}: ${disease}`;
  }
  return raw.replace(/_/g, ' ').trim();
}

/**
 * Retrieve comprehensive agronomic details for any PlantVillage disease label.
 */
export function getDiseaseKnowledge(rawName: string): DiseaseInfo {
  if (DISEASE_KNOWLEDGE[rawName]) {
    return DISEASE_KNOWLEDGE[rawName];
  }

  const isHealthy = rawName.toLowerCase().includes('healthy');
  const displayName = formatDiseaseName(rawName);
  const crop = displayName.split(':')[0] || 'Crop';

  return {
    displayName,
    crop,
    isHealthy,
    description: isHealthy
      ? `The ${crop} foliage is in healthy condition with normal vigor.`
      : `${displayName} detected on plant foliage. Follow cultural and targeted treatment recommendations.`,
    symptoms: isHealthy
      ? ['Vibrant green leaf coloration', 'Normal shoot turgor', 'No visible pathogenic spots']
      : ['Leaf discoloration observed', 'Lesions or spotting on foliar surface', 'Reduced vigor'],
    immediate: isHealthy
      ? ['Maintain current crop schedule', 'Continue regular weekly scouting']
      : ['Prune severely infected leaves', 'Improve canopy airflow', 'Avoid overhead watering'],
    chemical: isHealthy
      ? []
      : ['Apply targeted broad-spectrum fungicide or bactericide according to label instructions'],
    preventive: [
      'Practice crop rotation with non-host species',
      'Ensure proper spacing between plants',
      'Use certified pathogen-free seeds and disease-resistant cultivars'
    ]
  };
}
