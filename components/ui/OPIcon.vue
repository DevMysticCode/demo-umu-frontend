<template>
  <img
    :src="iconPath"
    class="op-icon"
    :class="props.class"
    :alt="`${name} icon`"
  />
</template>

<script setup lang="ts">
// Naming things is hard! OPIcon - OpenPropertyIcon

interface Props {
  name: string
  class?: string
}
const defaultClasses = 'w-5 h-5'
const props = withDefaults(defineProps<Props>(), {
  class: defaultClasses,
})

const iconMap: Record<string, string> = {
  logo: '/op-icons/logo.png',
  'user-code': '/op-icons/User-Code.svg',
  check: '/op-icons/Check.svg',
  'home-search': '/op-icons/Home-Search.svg',
  'building-community': '/op-icons/Building-Community.svg',
  apple: '/op-icons/Apple.svg',
  google: '/op-icons/Google.svg',
  facebook: '/op-icons/Facebook.svg',
  leftChevron: '/op-icons/backButtonIcon.svg',
  'create-account': '/images/createAccount.svg',
  userRegistration: '/op-icons/userRegistration.svg',
  house: '/op-icons/house.svg',
  apartment: '/op-icons/apartment.svg',
  land: '/op-icons/land.svg',
  commercial: '/op-icons/commercial.svg',
  semiDetached: '/op-icons/semiDetached.svg',
  terrace: '/op-icons/terrace.svg',
  singleFloorBungalow: '/op-icons/singleFloorBunglow.svg',
  garden: '/op-icons/garden.svg',
  publicTransport: '/op-icons/publicTransport.svg',
  driveway: '/op-icons/driveway.svg',
  mobileSignal: '/op-icons/mobileSignal.svg',
  goodEnergy: '/op-icons/goodEnergy.svg',
  closeToPublicPark: '/op-icons/closeToPublicPark.svg',
  closeToSchool: '/op-icons/closeToSchool.svg',
  homeOfficeSpace: '/op-icons/homeOfficeSpace.svg',
  radioUnchecked: '/op-icons/radioUnchecked.svg',
  radioChecked: '/op-icons/radioChecked.svg',
  addressSearch: '/images/addressSearch.png',
  search: '/op-icons/search.svg',
  passwordShow: '/op-icons/passwordShow.svg',
  passwordHide: '/op-icons/passwordHide.svg',
  checkboxUnchecked: '/op-icons/checkboxUnchecked.svg',
  checkboxChecked: '/op-icons/checkboxChecked.svg',
  explore: '/op-icons/bottom-nav/explore.svg',
  passport: '/op-icons/bottom-nav/passport.svg',
  marketplace: '/op-icons/bottom-nav/marketplace.svg',
  rewards: '/op-icons/bottom-nav/rewards.svg',
  learn: '/op-icons/bottom-nav/learn.svg',
  propertySearch: '/op-icons/explore/propertySearch.png',
  accessPassport: '/op-icons/property-nav/accessPassport.svg',
  registerInterest: '/op-icons/property-nav/registerInterest.svg',
  saveProperty: '/op-icons/property-nav/saveProperty.svg',
  tapOwner: '/op-icons/property-nav/tapOwner.svg',
  buyer: '/op-icons/passportview3d/buyer.png',
  seller: '/op-icons/passportview3d/seller.png',
  pin: '/op-icons/passportview/pin.svg',
  caretDown: '/op-icons/passportview/caretDown.svg',
  addCollaborator: '/op-icons/passportview/addCollaborator.svg',
  list: '/op-icons/passportview3d/list.png',
  map: '/op-icons/passportview3d/map.png',
  published: '/op-icons/passportview3d/published.png',
  sections3d: '/op-icons/passportview3d/sections.png',
  street3d: '/op-icons/passportview3d/street.png',
  vault3d: '/op-icons/passportview3d/vault.png',
  timeline3d: '/op-icons/passportview3d/timeline.png',
  buyers3d: '/op-icons/passportview3d/buyers.png',
  caretRight: '/op-icons/passportview/caretRight.svg',
  // 'instructions' is the DB-seeded icon key for the Ownership Profile
  // section (see backend prisma/seed.ts). Point it at the new 3D
  // illustration so the map, section header and question screens all
  // pick up the new artwork without a data migration.
  instructions: '/op-icons/passportview/ownerShipProfile.png',
  // Passport section icons — swapped to the client's 3D illustration
  // PNGs (background already stripped so they sit cleanly on any card).
  // Filenames follow the client's spelling exactly ("gurantess",
  // "ownerShip", "parkings") so re-uploads don't need renames.
  // `leasehold` stays SVG until the client provides an illustration.
  ownershipProfile: '/op-icons/passportview/ownerShipProfile.png',
  boundaries: '/op-icons/passportview/boundaries.png',
  disputesAndComplaints: '/op-icons/passportview/disputesAndComplaints.png',
  noticesAndProposals: '/op-icons/passportview/noticesAndProposals.png',
  alterationsAndPlanning: '/op-icons/passportview/alterationsAndPlanning.png',
  guaranteesAndWarranties:
    '/op-icons/passportview/gurantessAndWarranties.png',
  insurance: '/op-icons/passportview/insurance.png',
  environmental: '/op-icons/passportview/environmental.png',
  rightsAndInformalArrangements:
    '/op-icons/passportview/rightsAndInformalArrangements.png',
  parking: '/op-icons/passportview/parkings.png',
  otherCharges: '/op-icons/passportview/otherCharges.png',
  occupiers: '/op-icons/passportview/occupiers.png',
  services: '/op-icons/passportview/services.png',
  transactionInformation: '/op-icons/passportview/transactionInformation.png',
  fixturesAndFittings: '/op-icons/passportview/fixturesAndFittings.png',
  leasehold: '/op-icons/passportview/leasehold.svg',
  titleDeedsAndPlan: '/op-icons/passportview/titleDeedsAndPlan.png',
  searches: '/op-icons/passportview/searches.png',
  // Generate via scripts/generate-icons.py (surveys entry) once an
  // OPENAI_API_KEY is available; falls back to /op-icons/default.svg
  // until public/op-icons/passportview/surveys.png exists.
  surveys: '/op-icons/passportview/surveys.png',
  info: '/op-icons/passportview/steps/info.svg',
  playIcon: '/op-icons/passportview/steps/play-icon.svg',
  rewardBox: '/op-icons/passportview/steps/rewardBox.svg',
  appleNew: '/icons/AppleNewIcon.svg',
  googleNew: '/icons/GoogleNewIcon.svg',
  facebookNew: '/icons/FacebookNewIcon.svg',
  leftChevronWhite: '/icons/leftChevronWhite.svg',
  wishlist: '/icons/wishlist.svg',
  share: '/icons/share.svg',
  messages: '/op-icons/property/messages.svg',
  airdrop: '/op-icons/property/airdrop.svg',
  instagram: '/op-icons/property/instagram.svg',
  messagesLight: '/op-icons/property/messagesLight.svg',
  whatsapp: '/op-icons/property/whatsapp.svg',
  matchToBuyers: '/op-icons/passportview3d/matchToBuyers.png',
  pending: '/op-icons/passportview/pending.svg',
  upload: '/op-icons/passportview/upload.svg',
  scan: '/op-icons/passportview/scan.svg',
  underReview: '/op-icons/passportview/steps/underReview.svg',
  infoCircle: '/op-icons/passportview/steps/infoCircle.svg',
  expertIcon: '/op-icons/passportview/steps/expertIcon.svg',
  progressMan: '/op-icons/passportview/progressMan.svg',
  roadLeftToRight: '/op-icons/passportview/roadLeftToRight.svg',
  roadRightToLeft: '/op-icons/passportview/roadRightToLeft.svg',
  giftIcon: '/op-icons/passportview/giftIcon.svg',
  mapBackgroundTile: '/op-icons/passportview/mapBackgroundTile.svg',
  pointsLock: '/op-icons/passportview/pointsLock.svg',
  lightBulb: '/op-icons/passportview/lightBulb.svg',
  addMoreButton: '/op-icons/passportview/addMoreButton.svg',
  backgroundImage: '/op-icons/backgroundImage.jpeg',
  pendingCircle: '/op-icons/passportview/pendingCircle.svg',
  boundariesMap: '/op-icons/passportview/boundariesMap.svg',
  ownershipProfileNotes: '/op-icons/passportview/ownershipProfileNotes.svg',
  visitLink: '/op-icons/passportview/visitLink.svg',
  helpIcon: '/op-icons/passportview/steps/helpIcon.svg',
  environmentalNotes: '/op-icons/passportview/steps/environmentalNotes.svg',
  dog: '/op-icons/passportview/map/dog.svg',
  lampPost: '/op-icons/passportview/map/lampPost.svg',
  orangeDog: '/op-icons/passportview/map/orangeDog.svg',
  post: '/op-icons/passportview/map/post.svg',
  postInverted: '/op-icons/passportview/map/postInverted.svg',
  tree: '/op-icons/passportview/map/tree.svg',
  walkingLady: '/op-icons/passportview/map/walkingLady.svg',
  sellersHub: '/op-icons/explore/sellersHub.svg',
  buyersHub: '/op-icons/explore/buyersHub.svg',
  findTrustedUsers: '/op-icons/explore/findTrustedUsers.svg',
  like: '/op-icons/explore/like.svg',
  dislike: '/op-icons/explore/dislike.svg',
  passportPercentage: '/op-icons/explore/passportPercentage.svg',
  sqft: '/op-icons/explore/sqft.svg',
  verified: '/op-icons/explore/verified.svg',
  bedroom: '/op-icons/explore/bedroom.svg',
  bathroom: '/op-icons/explore/bathroom.svg',
  matchPercentage: '/op-icons/explore/matchPercentage.svg',
  searchSuggestions: '/op-icons/explore/searchSuggestions.svg',
  currentLocation: '/op-icons/explore/currentLocation.svg',
  drawOnMaps: '/op-icons/explore/drawOnMap.svg',
  passportAvailable: '/op-icons/explore/passportAvailable.svg',
  chevronRight: '/op-icons/explore/chevronRight.svg',
  searchResults: '/op-icons/explore/searchResults.svg',
  bedroomWhite: '/op-icons/property/bedroomWhite.svg',
  bathroomWhite: '/op-icons/property/bathroomWhite.svg',
  sqftWhite: '/op-icons/property/sqftWhite.svg',
  floorPlan: '/op-icons/property/floorPlan.png',
  titleNumber: '/op-icons/property/titleNumber.svg',
  uprn: '/op-icons/property/titleNumber.svg',
  epcRating: '/op-icons/property/epcRating.svg',
  tenure: '/op-icons/property/tenure.svg',
  yearBuilt: '/op-icons/property/yearBuilt.svg',
  externalLink: '/op-icons/property/externalLink.svg',
  locationFilled: '/op-icons/property/locationFilled.svg',
  train: '/op-icons/property/train.svg',
  airport: '/op-icons/property/airport.svg',
  filterExplore: '/op-icons/filter/explore.svg',
  filterPriceRange: '/op-icons/filter/priceRange.svg',
  filterPropertyType: '/op-icons/filter/propertyType.svg',
  exploreExternalLink: '/op-icons/explore/externalLink.svg',
  nationalRailLogo: '/op-icons/explore/nationalRailLogo.svg',
  mrtLogo: '/op-icons/explore/mrt.svg',
  trainWhite: '/op-icons/explore/trainWhite.svg',
  verifyOwnership: '/op-icons/verifyOwnership/verifyOwnership.svg',
  ownershipVerified: '/op-icons/verifyOwnership/ownershipVerified.svg',
  governmentLogo: '/op-icons/verifyOwnership/governmentLogo.svg',
  startVerification: '/op-icons/verifyOwnership/startVerification.svg',
  nothingSaved: '/op-icons/verifyOwnership/nothingSaved.svg',
  verifiedFilled: '/op-icons/verifyOwnership/verifiedFilled.svg',
  successfulProcess: '/op-icons/verifyOwnership/successfulProcess.svg',
  verifiedDocument: '/op-icons/verifyOwnership/verifiedDocument.svg',
  personalInformation: '/op-icons/profile/personalInformation.svg',
  collaborators: '/op-icons/profile/collaborators.svg',
  yourDocuments: '/op-icons/profile/yourDocuments.svg',
  snapshots: '/op-icons/profile/snapshots.svg',
  savedProperties: '/op-icons/profile/savedProperties.svg',
  billingPaymentHistory: '/op-icons/profile/billingPaymentHistory.svg',
  settings: '/op-icons/profile/settings.svg',
  helpSupport: '/op-icons/profile/helpSupport.svg',
  calendar: '/op-icons/profile/calendar.svg',
  learnAskAI: '/op-icons/profile/learnAskAI.svg',
  proMemberIcon: '/op-icons/profile/proMemberIcon.svg',
  buyerPropertyType: '/op-icons/buyer-passport/propertyType.png',
  buyerAreaSqft: '/op-icons/buyer-passport/areaSqft.png',
  buyerEpcRating: '/op-icons/buyer-passport/epcRating.png',
  buyerTenure: '/op-icons/buyer-passport/tenure.png',
  buyerYearBuilt: '/op-icons/buyer-passport/yearBuilt.png',
  buyerTitleNumber: '/op-icons/buyer-passport/titleNumber.png',
  tapTheOwner: '/op-icons/property/tapTheOwner.svg',
  registerInterestDrawer: '/op-icons/explore/registerInterest.svg',
  opLogo: '/op-icons/opLogo.png',
}

const iconPath = computed(() => {
  return iconMap[props.name] || '/op-icons/default.svg'
})
</script>

<style scoped>
/*
 * Icons are sized by the width/height utility classes passed in via
 * `:class` (e.g. w-[80px] h-[80px]). Without object-fit the browser
 * defaults to `fill`, which stretches non-square 3D PNGs to the box and
 * visibly clips/distorts them inside rounded containers. `contain` scales
 * the artwork to fit the box while preserving its aspect ratio, so an
 * icon can never bleed outside or be cropped regardless of container size.
 */
.op-icon {
  object-fit: contain;
}
</style>
