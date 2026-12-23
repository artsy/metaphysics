import { GraphQLObjectType, GraphQLSchema, specifiedDirectives } from "graphql"
import { ArtworkOrEditionSetType } from "schema/v2/artworkOrEditionSet"
import { ResolverContext } from "types/graphql"
import Article from "./article"
import Articles from "./articles"
import ArticlesConnection from "./articlesConnection"
import Artist from "./artist"
import Artists, { artistsConnection } from "./artists"
import { CuratedTrendingArtists } from "./artists/curatedTrending"
import { mergeArtistsMutation } from "./artists/mergeArtistsMutation"
import Artwork from "./artwork"
import { ArtistArtworkGridType } from "./artwork/artworkContextGrids/ArtistArtworkGrid"
import { AuctionArtworkGridType } from "./artwork/artworkContextGrids/AuctionArtworkGrid"
import { Author, AuthorsConnection } from "./author"
import { PartnerArtworkGridType } from "./artwork/artworkContextGrids/PartnerArtworkGrid"
import { RelatedArtworkGridType } from "./artwork/artworkContextGrids/RelatedArtworkGrid"
import { ShowArtworkGridType } from "./artwork/artworkContextGrids/ShowArtworkGrid"
import { ArtworkVersionType } from "./artwork_version"
import { commerceTypes } from "./commerce"
import {
  commerceMutationFields,
  commerceQueryFields,
  ViewerCommerceOrders,
} from "./commerce/rootFields"
import ArtworkAttributionClasses from "./artworkAttributionClasses"
import ArtworkMediums from "./artworkMediums"
import Artworks from "./artworks"
import CreateAssetRequestLoader from "./asset_uploads/create_asset_request_mutation"
import CreateGeminiEntryForAsset from "./asset_uploads/finalize_asset_mutation"
import { AuctionResult } from "./auction_result"
import { cities } from "./cities"
import { City } from "./city"
import { CityGuideCities } from "./city/cityGuideCities"
import { createCityArticleMutation } from "./cityContent/mutations/createCityArticleMutation"
import { updateCityArticleMutation } from "./cityContent/mutations/updateCityArticleMutation"
import { deleteCityArticleMutation } from "./cityContent/mutations/deleteCityArticleMutation"
import { createCityVideoMutation } from "./cityContent/mutations/createCityVideoMutation"
import { updateCityVideoMutation } from "./cityContent/mutations/updateCityVideoMutation"
import { deleteCityVideoMutation } from "./cityContent/mutations/deleteCityVideoMutation"
import { createArtistStoryMutation } from "./artistStory/mutations/createArtistStoryMutation"
import { createArtistStoryVideoMutation } from "./artistStory/mutations/createArtistStoryVideoMutation"
import { updateArtistStoryMutation } from "./artistStory/mutations/updateArtistStoryMutation"
import { updateArtistStoryVideoMutation } from "./artistStory/mutations/updateArtistStoryVideoMutation"
import { deleteArtistStoryMutation } from "./artistStory/mutations/deleteArtistStoryMutation"
import { deleteArtistStoryHeaderImageMutation } from "./artistStory/mutations/deleteArtistStoryHeaderImageMutation"
import { deleteArtistStoryVideoMutation } from "./artistStory/mutations/deleteArtistStoryVideoMutation"
import { createAccountRequestMutation } from "./createAccountRequestMutation"
import { createVerifiedRepresentativeMutation } from "./verifiedRepresentative/createVerifiedRepresentativeMutation"
import { deleteVerifiedRepresentativeMutation } from "./verifiedRepresentative/deleteVerifiedRepresentativeMutation"
import { createHeroUnitMutation } from "./HeroUnit/createHeroUnitMutation"
import { deleteHeroUnitMutation } from "./HeroUnit/deleteHeroUnitMutation"
import { heroUnit } from "./HeroUnit/heroUnit"
import { heroUnitsConnection } from "./HeroUnit/heroUnitsConnection"
import { modelChangesConnection } from "./modelChange/modelChangesConnection"
import { updateHeroUnitMutation } from "./HeroUnit/updateHeroUnitMutation"
import { artworksCollectionsBatchUpdateMutation } from "./me/artworksCollectionsBatchUpdateMutation"
import { createCollectionMutation } from "./me/createCollectionMutation"
import { deleteCollectionMutation } from "./me/deleteCollectionMutation"
import {
  notificationPreferences,
  updateNotificationPreferencesMutation,
} from "./notification_preferences"
// import Collection from "./collection"
import { CreditCard } from "./credit_card"
import { DeleteArtworkImageMutation } from "./deleteArtworkImageMutation"
import { ReprocessArtworkImageMutation } from "./reprocessArtworkImageMutation"
import { OrderPartyUnionType } from "./ecommerce/types/order_party_union"
import Fair from "./fair"
import Fairs, { fairsConnection } from "./fairs"
import { Feature } from "./Feature"
import FilterPartners from "./filter_partners"
import { filterArtworksConnection } from "./filterArtworksConnection"
import { Location } from "./location"
import Gene from "./gene"
// import ExternalPartner from "./external_partner"
// import Fairs from "./fairs"
import GeneFamilies from "./gene_families"
import Genes from "./genes"
import { HighlightsField } from "./Highlights"
import HomePage from "./home"
import { HomeView } from "./homeView"
import Me from "./me"
import { BidderPositionMutation } from "./me/bidder_position_mutation"
// import SaleArtwork from "./sale_artwork"
import MatchArtist from "./match/artist"
// import { SaleArtworksConnectionField } from "./sale_artworks"
import Partner from "schema/v2/partner/partner"
import Conversation from ".//conversation"
import { updateArtistMutation } from "./artist/updateArtistMutation"
import { refreshArtistAccentColorOptionsMutation } from "./artist/refreshArtistAccentColorOptionsMutation"
import { updateArtistSocialsMutation } from "./artist/updateArtistSocialsMutation"
import UpdateCollectorProfileWithID from "./CollectorProfile/mutations/updateCollectorProfileWithID"
import SendConversationMessageMutation from "./conversation/send_message_mutation"
import { submitInquiryRequestMutation } from "./conversation/submit_inquiry_request_mutation"
import UpdateConversationMutation from "./conversation/update_conversation_mutation"
import createBidderMutation from "./me/create_bidder_mutation"
import createCreditCardMutation from "./me/create_credit_card_mutation"
import { deleteBankAccountMutation } from "./me/delete_bank_account_mutation"
import { deleteCreditCardMutation } from "./me/delete_credit_card_mutation"
import { deleteCollectorProfileIconMutation } from "./me/deleteCollectorProfileIconMutation"
import dislikeArtworkMutation from "./me/dislikeArtworkMutation"
import { dismissTaskMutation } from "./me/dismiss_task_mutation"
import FollowArtist from "./me/follow_artist"
import FollowGene from "./me/follow_gene"
import FollowProfile from "./me/follow_profile"
import FollowShow from "./me/follow_show"
import { myCollectionCreateArtworkMutation } from "./me/myCollectionCreateArtworkMutation"
import { myCollectionDeleteArtworkMutation } from "./me/myCollectionDeleteArtworkMutation"
import { myCollectionUpdateArtworkMutation } from "./me/myCollectionUpdateArtworkMutation"
import saveArtworkMutation from "./me/saveArtworkMutation"
import { sendConfirmationEmailMutation } from "./me/sendConfirmationEmailMutation"
import UpdateCollectorProfile from "./me/update_collector_profile"
import UpdateMyUserProfileMutation from "./me/update_me_mutation"
import { updateCollectionMutation } from "./me/updateCollectionMutation"
import { updateMyPasswordMutation } from "./me/updateMyPasswordMutation"
import {
  UserAddressType,
  UserAddressOrErrorsUnion,
} from "./me/userAddress/index"
import {
  createUserAddressMutation,
  updateUserAddressMutation,
  deleteUserAddressMutation,
  updateUserDefaultAddressMutation,
} from "./me/userAddress/mutations"
import ObjectIdentification from "./object_identification"
import { OrderedSet } from "./OrderedSet"
import { addOrderedSetItemMutation } from "./OrderedSet/addOrderedSetItemMutation"
import { createOrderedSetMutation } from "./OrderedSet/createOrderedSetMutation"
import { deleteOrderedSetItemMutation } from "./OrderedSet/deleteOrderedSetItemMutation"
import { deleteOrderedSetMutation } from "./OrderedSet/deleteOrderedSetMutation"
import OrderedSets from "./OrderedSet/orderedSets"
import { updateOrderedSetMutation } from "./OrderedSet/updateOrderedSetMutation"
import PartnerArtworks from "./partner/partnerArtworks"
import Profile from "./profile"
import { addUserRoleMutation } from "./users/addUserRoleMutation"
import { createUserAdminNoteMutation } from "./users/createUserAdminNoteMutation"
import { deleteUserAdminNoteMutation } from "./users/deleteUserAdminNoteMutation"
import deleteUserMutation from "./users/deleteUserMutation"
import { deleteUserRoleMutation } from "./users/deleteUserRoleMutation"
import { updateUserMutation } from "./users/updateUserMutation"
import { updateUserSaleProfileMutation } from "./users/updateUserSaleProfileMutation"
// import Partner from "schema/v2/partner/partner"
import PartnerCategories from "./partner/partner_categories"
import PartnerCategory from "./partner/partner_category"
import { PartnersConnection } from "./partner/partners"
import { RequestLocationField } from "./requestLocation"
import { endSaleMutation } from "./sale/end_sale_mutation"
import Sale from "./sale/index"
import SaleArtwork from "./sale_artwork"
import { SaleArtworksConnectionField } from "./sale_artworks"
import { SalesConnectionField } from "./sales"
import { Search } from "./search"
import { SearchableItem } from "./SearchableItem"
import { SearchDropdown, TrendingSearches } from "./searchDropdown"
import { sendFeedbackMutation } from "./sendFeedbackMutation"
import Show from "./show"
import ShippingPreset from "./shippingPreset"
import { Shows } from "./shows"
import { startIdentityVerificationMutation } from "./startIdentityVerificationMutation"
import StaticContent from "./static_content"
import System from "./system"
// import SuggestedGenes from "./suggested_genes"
import { TagField } from "./tag"
import { TargetSupply } from "./TargetSupply"
import { UserField } from "./user"
// import TrendingArtists from "./artists/trending"
import { updateQuizMutation } from "schema/v2/updateQuizMutation"
import { AdminField } from "./featureFlags/admin"
import { createFeatureFlagMutation } from "./featureFlags/admin/mutations/createFeatureFlagMutation"
import { deleteFeatureFlagMutation } from "./featureFlags/admin/mutations/deleteFeatureFlagMutation"
import { toggleFeatureFlagMutation } from "./featureFlags/admin/mutations/toggleFeatureFlagMutation"
import { updateFeatureFlagMutation } from "./featureFlags/admin/mutations/updateFeatureFlagMutation"
import { channel } from "./article/channel"
import { createArtistMutation } from "./artist/createArtistMutation"
import { createCanonicalArtistMutation } from "./artist/createCanonicalArtistMutation"
import { deleteArtistMutation } from "./artist/deleteArtistMutation"
import { createArtnetImportMutation } from "./artnet/artnetImportMutation"
import { cleanupArtnetPartnerMutation } from "./artnet/cleanupArtnetPartnerMutation"
import { ArtnetImport } from "./artnet/artnetImport"
import { CreateArtnetImportArtistAssignmentMutation } from "./artnet/createArtnetImportArtistAssignmentMutation"
import { createArtnetArtworkMutation } from "./artnet/createArtnetArtworkMutation"
import { updateArtnetArtworkMutation } from "./artnet/updateArtnetArtworkMutation"
import { deleteArtnetArtworkMutation } from "./artnet/deleteArtnetArtworkMutation"
import { dismissArtnetPushIssueMutation } from "./artnet/dismissArtnetPushIssueMutation"
import { retryArtnetPushIssueMutation } from "./artnet/retryArtnetPushIssueMutation"
import { finalizeArtnetImportMutation } from "./artnet/finalizeArtnetImportMutation"
import { updateArtnetEditionSetMutation } from "./artnet/updateArtnetEditionSetMutation"
import { createArtworkMutation } from "./artwork/createArtworkMutation"
import { deleteArtworkMutation } from "./artwork/deleteArtworkMutation"
import { updateCatalogArtworkMutation } from "./artwork/updateCatalogArtworkMutation"
import { updateCatalogEditionSetMutation } from "./artwork/updateCatalogEditionSetMutation"
import { syncCatalogToArtworkMutation } from "./artwork/syncCatalogToArtworkMutation"
import { duplicateCatalogArtworkMutation } from "./artwork/duplicateCatalogArtworkMutation"
import { updateArtworkMutation } from "./artwork/updateArtworkMutation"
import { generateArtworkDescriptionMutation } from "./artwork/generateArtworkDescriptionMutation"
import { repositionArtworkImagesMutation } from "./artwork/repositionArtworkImagesMutation"
import { artworkFilterSuggestions } from "./artworkFilterSuggestions"
import { artworksForUser } from "./artworksForUser"
import { artworksByImageConnection } from "./artworksByImageConnection"
import { authenticationStatus } from "./authenticationStatus"
import { BankAccount } from "./bank_account"
import { bulkUpdateArtworksMetadataMutation } from "./partner/BulkOperation/bulkUpdateArtworksMetadataMutation"
import { bulkDeleteArtworksMutation } from "./partner/BulkOperation/bulkDeleteArtworksMutation"
import { artsyShippingOptInMutation } from "./partner/ArtsyShippingOptIn/artsyShippingOptInMutation"
import { acceptPartnerAgreementMutation } from "./partner/acceptPartnerAgreementMutation"
import { Agreement } from "./agreement"
import { CollectorProfileForUser } from "./CollectorProfile/collectorProfile"
import { CollectorProfilesConnection } from "./CollectorProfile/collectorProfiles"
import { createConsignmentInquiryMutation } from "./consignments/createConsignmentInquiryMutation"
import Conversations from "./conversation/conversations"
import deleteConversationMutation from "./conversation/deleteConversationMutation"
import updateMessageMutation from "./conversation/updateMessageMutation"
import { createIdentityVerificationOverrideMutation } from "./createIdentityVerificationOverrideMutation"
import { externalField } from "./External/External"
import FairOrganizer from "./fair_organizer"
import { CreateFeatureMutation } from "./Feature/CreateFeatureMutation"
import { DeleteFeatureMutation } from "./Feature/DeleteFeatureMutation"
import { FeaturesConnection } from "./Feature/FeaturesConnection"
import { UpdateFeatureMutation } from "./Feature/UpdateFeatureMutation"
import { CreateFeaturedLinkMutation } from "./FeaturedLink/createFeaturedLinkMutation"
import { DeleteFeaturedLinkMutation } from "./FeaturedLink/deleteFeaturedLinkMutation"
import { FeaturedLinksConnection } from "./FeaturedLink/featuredLinksConnection"
import { UpdateFeaturedLinkMutation } from "./FeaturedLink/updateFeaturedLinkMutation"
import {
  IdentityVerification,
  identityVerificationsConnection,
} from "./identityVerification"
import { departments, job, jobs } from "./jobs"
import { MarkdownContent } from "./markdownContent"
import { MatchConnection } from "./Match"
import { createUserInterestMutation } from "./me/createUserInterestMutation"
import { createUserInterestsMutation } from "./me/createUserInterestsMutation"
import { deleteUserAccountMutation } from "./me/delete_account_mutation"
import { deleteUserInterestMutation } from "./me/deleteUserInterestMutation"
import { deleteUserInterestsMutation } from "./me/deleteUserInterestsMutation"
import { linkAuthenticationMutation } from "./me/linkAuthenticationMutation"
import { markAllNotificationsAsReadMutation } from "./me/mark_all_notifications_as_read_mutation"
import { markNotificationAsReadMutation } from "./me/mark_notification_as_read_mutation"
import { confirmPasswordMutation } from "./me/confirmPasswordMutation"
import { createImageMutation } from "./me/createImageMutation"
import { transferMyCollectionMutation } from "./me/transferMyCollectionMutation"
import { recordArtworkViewMutation } from "./me/recordArtworkViewMutation"
import { recordGuidedTourEventMutation } from "./me/guidedTour/recordGuidedTourEventMutation"
import { markNotificationsAsSeenMutation } from "./me/markNotificationsAsSeenMutation"
import { requestPriceEstimateMutation } from "./me/requestPriceEstimate"
import { requestConditionReportMutation } from "./me/requestConditionReportMutation"
import { cancelResaleSubmissionMutation } from "./me/resaleSubmission/cancelResaleSubmissionMutation"
import { createResaleSubmissionsMutation } from "./me/resaleSubmission/createResaleSubmissionsMutation"
import { deleteResaleSubmissionImageMutation } from "./me/resaleSubmission/deleteResaleSubmissionImageMutation"
import { updateResaleSubmissionMutation } from "./me/resaleSubmission/updateResaleSubmissionMutation"
import { sendIdentityVerificationEmailMutation } from "./me/sendIdentityVerificationEmailMutation"
import { triggerCampaignMutation } from "./me/triggerCampaignMutation"
import { unlinkAuthenticationMutation } from "./me/unlinkAuthenticationMutation"
import { NotificationsConnection } from "./notifications"
import { OrderedSetsConnection } from "./OrderedSet/orderedSetsConnection"
import { CreatePageMutation } from "./Page/CreatePageMutation"
import { DeletePageMutation } from "./Page/DeletePageMutation"
import { Page } from "./Page/Page"
import { PagesConnection } from "./Page/PagesConnection"
import { UpdatePageMutation } from "./Page/UpdatePageMutation"
import { PartnerArtistDocumentsConnection } from "./partner/partnerArtistDocumentsConnection"
import { PartnerShowDocumentsConnection } from "./partner/partnerShowDocumentsConnection"
import { PartnerUserNote } from "./partner/PartnerUserNote/PartnerUserNoteType"
import { CreatePartnerUserNoteMutation } from "./partner/PartnerUserNote/createPartnerUserNoteMutation"
import { UpdatePartnerUserNoteMutation } from "./partner/PartnerUserNote/updatePartnerUserNoteMutation"
import { DeletePartnerUserNoteMutation } from "./partner/PartnerUserNote/deletePartnerUserNoteMutation"
import { updateCMSLastAccessTimestampMutation } from "./partner/updateCMSLastAccessTimestampMutation"
import { updatePartnerFlagsMutation } from "./partner/updatePartnerFlagsMutation"
import { updatePartnerMutation } from "./partner/updatePartnerMutation"
import { updateProfileMutation } from "./profile/updateProfileMutation"
import { PaymentMethodUnion, WireTransferType } from "./payment_method_union"
import { PhoneNumber } from "./phoneNumber"
import { PreviewSavedSearchField } from "./previewSavedSearch"
import { Profiles } from "./profiles"
import { RecentlySoldArtworks } from "./recentlySoldArtworks"
import { ConsignmentSubmissionField } from "./consignmentSubmission"
import { SearchCriteriaLabel } from "./previewSavedSearch/searchCriteriaLabel"
import { shortcut } from "./shortcut"
import { Users } from "./users"
import { createUserInterestForUser } from "./users/createUserInterestForUserMutation"
import { createUserSaleProfileMutation } from "./users/createUserSaleProfileMutation"
import { deleteUserInterestForUser } from "./users/deleteUserInterestForUserMutation"
import VanityURLEntity from "./vanityURLEntity"
import { VerifyAddress } from "./verifyAddress"
import { updateUserInterestMutation } from "./me/updateUserInterestMutation"
import { updateUserInterestsMutation } from "./me/updateUserInterestsMutation"
import { createPartnerOfferMutation } from "./createPartnerOfferMutation"
import { authorizeEmailAccountMutation } from "./me/authorizeEmailAccountMutation"
import { completeEmailOAuthMutation } from "./me/completeEmailOAuthMutation"
import { deleteEmailAccountMutation } from "./me/deleteEmailAccountMutation"
import { refreshEmailAccountWatchMutation } from "./me/refreshEmailAccountWatchMutation"
import { updateEmailAccountMutation } from "./me/updateEmailAccountMutation"
import { requestEmailBackfillMutation } from "./me/requestEmailBackfillMutation"
import { emailBackfillRun } from "./me/emailBackfillRun"
import { supportEmailAccounts } from "./me/emailAccount"
import { syncEmailAccountMutation } from "./me/syncEmailAccountMutation"
import { replyToEmailMessageMutation } from "./me/replyToEmailMessageMutation"
import { authorizeInstagramAccountMutation } from "./me/authorizeInstagramAccountMutation"
import { completeInstagramOAuthMutation } from "./me/completeInstagramOAuthMutation"
import { deleteInstagramAccountMutation } from "./me/deleteInstagramAccountMutation"
import { refreshInstagramAccountMutation } from "./me/refreshInstagramAccountMutation"
import { authorizeMailchimpAccountMutation } from "./me/authorizeMailchimpAccountMutation"
import { completeMailchimpOAuthMutation } from "./me/completeMailchimpOAuthMutation"
import { deleteMailchimpAccountMutation } from "./me/deleteMailchimpAccountMutation"
import { createMailchimpCampaignMutation } from "./createMailchimpCampaignMutation"
import { createBrandKitMutation } from "./partner/Mutations/createBrandKitMutation"
import { createPartnerPermissionGrantMutation } from "./partner/Mutations/createPartnerPermissionGrantMutation"
import { deletePartnerPermissionGrantMutation } from "./partner/Mutations/deletePartnerPermissionGrantMutation"
import { enableArtOSForPartnerMutation } from "./partner/Mutations/enableArtOSForPartnerMutation"
import { updatePartnerPermissionGrantMutation } from "./partner/Mutations/updatePartnerPermissionGrantMutation"
import { PartnerPermissionPresetsField } from "./partner/partnerPermissionGrant"
import { updateBrandKitMutation } from "./partner/Mutations/updateBrandKitMutation"
import { deleteBrandKitMutation } from "./partner/Mutations/deleteBrandKitMutation"
import { updateBrandKitLogoMutation } from "./partner/Mutations/updateBrandKitLogoMutation"
import { deleteBrandKitLogoMutation } from "./partner/Mutations/deleteBrandKitLogoMutation"
import { createInstagramPostMutation } from "./createInstagramPostMutation"
import { instagramPost, instagramPostsConnection } from "./instagramPost"
import {
  mailchimpCampaign,
  mailchimpCampaignsConnection,
} from "./mailchimpCampaign"
import {
  crmContact,
  crmContactCustomFieldNames,
  crmContactsConnection,
} from "./crmContact/crmContact"
import {
  crmContactList,
  crmContactListsConnection,
} from "./crmContact/crmContactList"
import {
  addCRMContactsToListMutation,
  addCRMContactToListMutation,
  createCRMContactListMutation,
  deleteCRMContactListMutation,
  removeCRMContactFromListMutation,
  removeCRMContactsFromListMutation,
  updateCRMContactListMutation,
} from "./crmContact/crmContactListMutations"
import { crmActivitiesConnection, emailMessage } from "./crmContact/crmActivity"
import { crmPurchase, crmPurchasesConnection } from "./crmContact/crmPurchase"
import {
  createCRMPurchaseMutation,
  deleteCRMPurchaseMutation,
  updateCRMPurchaseMutation,
} from "./crmContact/crmPurchaseMutations"
import {
  emailSenderReview,
  emailSenderReviewsConnection,
} from "./crmContact/emailSenderReview"
import {
  crmContactEmail,
  crmContactEmailsConnection,
} from "./crmContact/crmContactEmail"
import {
  crmContactAddress,
  crmContactAddressesConnection,
} from "./crmContact/crmContactAddress"
import {
  saveCRMContactAddressMutation,
  deleteCRMContactAddressMutation,
  updateCRMContactAddressMutation,
} from "./crmContact/crmContactAddressMutations"
import {
  crmContactLocation,
  crmContactLocationsConnection,
} from "./crmContact/crmContactLocation"
import {
  archiveCRMContactMutation,
  createCRMContactMutation,
  unarchiveCRMContactMutation,
  updateCRMContactMutation,
} from "./crmContact/crmContactMutations"
import { crmEmailIgnoreRulesConnection } from "./crmEmailIgnoreRule/crmEmailIgnoreRule"
import {
  createCRMEmailIgnoreRuleMutation,
  deleteCRMEmailIgnoreRuleMutation,
} from "./crmEmailIgnoreRule/crmEmailIgnoreRuleMutations"
import {
  approveEmailSenderReviewMutation,
  skipEmailSenderReviewMutation,
  unskipEmailSenderReviewMutation,
} from "./crmContact/emailSenderReviewMutations"
import {
  createCRMActivityMutation,
  deleteCRMActivityMutation,
  updateCRMActivityMutation,
} from "./crmContact/crmActivityMutations"
import {
  createCRMContactEmailMutation,
  deleteCRMContactEmailMutation,
  updateCRMContactEmailMutation,
} from "./crmContact/crmContactEmailMutations"
import {
  createCRMContactLocationMutation,
  deleteCRMContactLocationMutation,
  updateCRMContactLocationMutation,
} from "./crmContact/crmContactLocationMutations"
import { createAlertMutation } from "./Alerts/createAlertMutation"
import { updateAlertMutation } from "./Alerts/updateAlertMutation"
import { deleteAlertMutation } from "./Alerts/deleteAlertMutation"
import createConversationMessageTemplateMutation from "./conversationMessageTemplate/createConversationMessageTemplateMutation"
import updateConversationMessageTemplateMutation from "./conversationMessageTemplate/updateConversationMessageTemplateMutation"
import deleteConversationMessageTemplateMutation from "./conversationMessageTemplate/deleteConversationMessageTemplateMutation"
import { discoveryCategoriesConnection } from "./discoveryCategoriesConnection"
import { discoveryCategoryConnection } from "./discoveryCategoryConnection"
import { discoveryCategoryArtworksConnection } from "./discoveryCategoryArtworksConnection"
import { artworkDuplicatePair } from "./artworkDuplicatePair/artworkDuplicatePair"
import { artworkDuplicatePairsConnection } from "./artworkDuplicatePair/artworkDuplicatePairs"
import { detectArtworkDuplicatesMutation } from "./artworkDuplicatePair/detectArtworkDuplicatesMutation"
import { dismissArtworkDuplicatePairMutation } from "./artworkDuplicatePair/dismissArtworkDuplicatePairMutation"
import { reopenArtworkDuplicatePairMutation } from "./artworkDuplicatePair/reopenArtworkDuplicatePairMutation"
import { mergeArtworkDuplicatePairMutation } from "./artworkDuplicatePair/mergeArtworkDuplicatePairMutation"
import { ArtworkResult } from "./artworkResult"
import { updateMeCollectionsMutation } from "./me/updateCollectionsMutation"
import { CreateSaleAgreementMutation } from "./SaleAgreements/createSaleAgreementMutation"
import { UpdateSaleAgreementMutation } from "./SaleAgreements/updateSaleAgreementMutation"
import { SaleAgreementsConnection } from "./SaleAgreements/saleAgreementsConnection"
import { SaleAgreement } from "./SaleAgreements/SaleAgreement"
import {
  MarketingCollection,
  MarketingCollections,
  CuratedMarketingCollections,
  DiscoveryMarketingCollections,
} from "./marketingCollections"
import { MarketingCategories } from "./marketingCategories"
import { createCareerHighlightMutation } from "./careerHighlight/createCareerHighlightMutation"
import { deleteCareerHighlightMutation } from "./careerHighlight/deleteCareerHighlightMutation"
import { updateCareerHighlightMutation } from "./careerHighlight/updateCareerHighlightMutation"
import { addArtworkToPartnerShowMutation } from "./Show/addArtworkToPartnerShowMutation"
import { addInstallShotToPartnerShowMutation } from "./Show/addInstallShotToPartnerShowMutation"
import { createPartnerShowMutation } from "./Show/createPartnerShowMutation"
import { createPartnerShowEventMutation } from "./Show/createPartnerShowEventMutation"
import { createPartnerShowDocumentMutation } from "./Show/createPartnerShowDocumentMutation"
import { deletePartnerShowMutation } from "./Show/deletePartnerShowMutation"
import { deletePartnerShowEventMutation } from "./Show/deletePartnerShowEventMutation"
import { deletePartnerShowDocumentMutation } from "./Show/deletePartnerShowDocumentMutation"
import { removeArtworkFromPartnerShowMutation } from "./Show/removeArtworkFromPartnerShowMutation"
import { removeInstallShotFromPartnerShowMutation } from "./Show/removeInstallShotFromPartnerShowMutation"
import { repositionArtworksInPartnerShowMutation } from "./Show/repositionArtworksInPartnerShowMutation"
import { repositionInstallShotsInPartnerShowMutation } from "./Show/repositionInstallShotsInPartnerShowMutation"
import { updateInstallShotForPartnerShowMutation } from "./Show/updateInstallShotForPartnerShowMutation"
import { updatePartnerShowMutation } from "./Show/updatePartnerShowMutation"
import { updatePartnerShowEventMutation } from "./Show/updatePartnerShowEventMutation"
import { updatePartnerShowDocumentMutation } from "./Show/updatePartnerShowDocumentMutation"
import { createCatalogArtworkDocumentMutation } from "./partner/Mutations/CatalogArtwork/createCatalogArtworkDocumentMutation"
import { deleteCatalogArtworkDocumentMutation } from "./partner/Mutations/CatalogArtwork/deleteCatalogArtworkDocumentMutation"
import { createPartnerListMutation } from "./partner/Mutations/PartnerList/createPartnerListMutation"
import { createPartnerListFromShowMutation } from "./partner/Mutations/PartnerList/createPartnerListFromShowMutation"
import { duplicatePartnerListMutation } from "./partner/Mutations/PartnerList/duplicatePartnerListMutation"
import { updatePartnerListMutation } from "./partner/Mutations/PartnerList/updatePartnerListMutation"
import { deletePartnerListMutation } from "./partner/Mutations/PartnerList/deletePartnerListMutation"
import { distributePartnerListMutation } from "./partner/Mutations/PartnerList/distributePartnerListMutation"
import { undistributePartnerListMutation } from "./partner/Mutations/PartnerList/undistributePartnerListMutation"
import { dismissPartnerListSyncConfirmationMutation } from "./partner/Mutations/PartnerList/dismissPartnerListSyncConfirmationMutation"
import { addArtworkToPartnerListMutation } from "./partner/Mutations/PartnerList/addArtworkToPartnerListMutation"
import { removeArtworkFromPartnerListMutation } from "./partner/Mutations/PartnerList/removeArtworkFromPartnerListMutation"
import { bulkAddArtworksToPartnerListMutation } from "./partner/Mutations/PartnerList/bulkAddArtworksToPartnerListMutation"
import { bulkDeleteArtworksFromPartnerListMutation } from "./partner/Mutations/PartnerList/bulkDeleteArtworksFromPartnerListMutation"
import { moveArtworksBetweenPartnerListsMutation } from "./partner/Mutations/PartnerList/moveArtworksBetweenPartnerListsMutation"
import { updatePartnerListArtworkPositionMutation } from "./partner/Mutations/PartnerList/updatePartnerListArtworkPositionMutation"
import { repositionPartnerListArtworksMutation } from "./partner/Mutations/PartnerList/repositionPartnerListArtworksMutation"
import { deletePartnerListPublicationMutation } from "./partner/Mutations/PartnerListPublication/deletePartnerListPublicationMutation"
import { createPartnerListPublicationMutation } from "./partner/Mutations/PartnerListPublication/createPartnerListPublicationMutation"
import { publishPartnerListPublicationMutation } from "./partner/Mutations/PartnerListPublication/publishPartnerListPublicationMutation"
import { unpublishPartnerListPublicationMutation } from "./partner/Mutations/PartnerListPublication/unpublishPartnerListPublicationMutation"
import { updatePartnerListPublicationCoverImageMutation } from "./partner/Mutations/PartnerListPublication/updatePartnerListPublicationCoverImageMutation"
import { deletePartnerListPublicationCoverImageMutation } from "./partner/Mutations/PartnerListPublication/deletePartnerListPublicationCoverImageMutation"
import { authenticatePrivateViewingRoomMutation } from "./privateViewingRoom/mutations/authenticatePrivateViewingRoomMutation"
import { createShippingPresetMutation } from "./ShippingPreset/createShippingPresetMutation"
import { updateShippingPresetMutation } from "./ShippingPreset/updateShippingPresetMutation"
import { deleteShippingPresetMutation } from "./ShippingPreset/deleteShippingPresetMutation"
import { createPartnerArtistDocumentMutation } from "./partner/Mutations/PartnerArtist/createPartnerArtistDocumentMutation"
import { createPartnerArtworksExportMutation } from "./partner/Mutations/createPartnerArtworksExportMutation"
import { deletePartnerArtistDocumentMutation } from "./partner/Mutations/PartnerArtist/deletePartnerArtistDocumentMutation"
import { deletePartnerArtistMutation } from "./partner/Mutations/PartnerArtist/deletePartnerArtistMutation"
import { repositionPartnerArtistArtworksMutation } from "./partner/Mutations/PartnerArtist/repositionPartnerArtistArtworksMutation"
import { updatePartnerArtistDocumentMutation } from "./partner/Mutations/PartnerArtist/updatePartnerArtistDocumentMutation"
import { assignArtistToPartnerMutation } from "./partner/Mutations/PartnerArtist/assignArtistToPartnerMutation"
import { updatePartnerArtistMutation } from "./partner/Mutations/PartnerArtist/updatePartnerArtistMutation"
import { VerifyUser } from "./verifyUser"
import { priceInsightsRootFields } from "./analytics/priceInsights"
import { ArtistSeries, ArtistSeriesConnection } from "./artistSeries"
import { homeViewSectionTypes } from "./homeView/sectionTypes"
import { CacheableDirective } from "directives/cacheableDirective"
import { OptionalFieldDirective } from "directives/optionalField/optionalFieldsDirectiveExtension"
import { PrincipalFieldDirective } from "directives/principalField/principalFieldDirectiveExtension"
import { commerceOptInMutation } from "./partner/CommerceOptIn/commerceOptInMutation"
import { commerceOptInReportMutation } from "./partner/CommerceOptIn/commerceOptInReportMutation"
import { ViewingRoom } from "./viewingRoom"
import { PrivateViewingRoom } from "./privateViewingRoom"
import { ViewingRoomsConnection } from "./viewingRoomConnection"
import { Invoice } from "./Invoice/invoice"
import { createInvoicePaymentMutation } from "./Invoice/createInvoicePaymentMutation"
import { Itinerary } from "./itinerary"
import { ItineraryStop } from "./itinerary/itineraryStopField"
import { ItinerariesConnectionField } from "./itinerary/itinerariesConnection"
import { addItineraryStopsMutation } from "./itinerary/mutations/addItineraryStopsMutation"
import { copyItineraryMutation } from "./itinerary/mutations/copyItineraryMutation"
import { createItineraryMutation } from "./itinerary/mutations/createItineraryMutation"
import { createItinerarySectionMutation } from "./itinerary/mutations/createItinerarySectionMutation"
import { createItineraryStopMutation } from "./itinerary/mutations/createItineraryStopMutation"
import { deleteItineraryMutation } from "./itinerary/mutations/deleteItineraryMutation"
import { deleteItinerarySectionMutation } from "./itinerary/mutations/deleteItinerarySectionMutation"
import { deleteItineraryStopMutation } from "./itinerary/mutations/deleteItineraryStopMutation"
import { publishItineraryMutation } from "./itinerary/mutations/publishItineraryMutation"
import { unpublishItineraryMutation } from "./itinerary/mutations/unpublishItineraryMutation"
import { updateItineraryMutation } from "./itinerary/mutations/updateItineraryMutation"
import { updateItinerarySectionMutation } from "./itinerary/mutations/updateItinerarySectionMutation"
import { updateItineraryStopMutation } from "./itinerary/mutations/updateItineraryStopMutation"
import { ackTaskMutation } from "./me/ack_task_mutation"
import { DiscoverArtworks } from "./infiniteDiscovery/discoverArtworks"
import {
  BackupSecondFactor,
  AppSecondFactor,
  SmsSecondFactor,
  BackupSecondFactors,
} from "./me/secondFactors/secondFactors"
import { createSmsSecondFactorMutation } from "./me/secondFactors/mutations/createSmsSecondFactor"
import { updateSmsSecondFactorMutation } from "./me/secondFactors/mutations/updateSmsSecondFactor"
import { createAppSecondFactorMutation } from "./me/secondFactors/mutations/createAppSecondFactor"
import { updateAppSecondFactorMutation } from "./me/secondFactors/mutations/updateAppSecondFactor"
import { createBackupSecondFactorsMutation } from "./me/secondFactors/mutations/createBackupSecondFactors"
import { disableSecondFactorMutation } from "./me/secondFactors/mutations/disableSecondFactor"
import { deliverSecondFactorMutation } from "./me/secondFactors/mutations/deliverSecondFactor"
import { enableSecondFactorMutation } from "./me/secondFactors/mutations/enableSecondFactor"
import { createAndSendBackupSecondFactorMutation } from "./users/createAndSendBackupSecondFactorMutation"
import { createViewingRoomMutation } from "./viewingRooms/mutations/createViewingRoomMutation"
import { createUserSeenArtworkMutation } from "./infiniteDiscovery/createUserSeenArtworkMutation"
import { excludeArtistFromDiscoveryMutation } from "./infiniteDiscovery/excludeArtistFromDiscoveryMutation"
import { updateViewingRoomMutation } from "./viewingRooms/mutations/updateViewingRoomMutation"
import { deleteViewingRoomMutation } from "./viewingRooms/mutations/deleteViewingRoomMutation"
import { deleteArtworkTemplateMutation } from "./artworkTemplate/mutations/deleteArtworkTemplateMutation"
import { publishViewingRoomMutation } from "./viewingRooms/mutations/publishViewingRoomMutation"
import { unpublishViewingRoomMutation } from "./viewingRooms/mutations/unpublishViewingRoomMutation"
import { repositionViewingRoomArtworksMutation } from "./viewingRooms/mutations/repositionViewingRoomArtworks"
import { updateViewingRoomArtworksMutation } from "./viewingRooms/mutations/updateViewingRoomArtworks"
import { updateViewingRoomSubsectionsMutation } from "./viewingRooms/mutations/updateViewingRoomSubsections"
import { ViewingRoomConnection } from "./viewingRooms"
import { Collection } from "./collection"
import { CreateArtworkImportMutation } from "./ArtworkImport/mutations/createArtworkImportMutation"
import { CreatePartnerArtworkImportMutation } from "./ArtworkImport/mutations/createPartnerArtworkImportMutation"
import { DeleteArtworkImportMutation } from "./ArtworkImport/mutations/deleteArtworkImportMutation"
import { CreateArtworkTemplateMutation } from "./artworkTemplate/mutations/createArtworkTemplateMutation"
import { CreateArtworkFromTemplateMutation } from "./artworkTemplate/mutations/createArtworkFromTemplateMutation"
import {
  ArtworkImport,
  PartnerConversionTemplates,
} from "./ArtworkImport/artworkImport"
import { UpdateArtworkImportMutation } from "./ArtworkImport/mutations/updateArtworkImportMutation"
import { UpdateArtworkImportRowMutation } from "./ArtworkImport/mutations/updateArtworkImportRowMutation"
import { CreateArtworkImportArtworksMutation } from "./ArtworkImport/mutations/createArtworkImportArtworksMutation"
import { CreateArtworkImportArtistMatchMutation } from "./ArtworkImport/mutations/createArtworkImportArtistMatchMutation"
import { CreateArtworkImportArtistAssignmentMutation } from "./ArtworkImport/mutations/createArtworkImportArtistAssignmentMutation"
import { CreateArtworkImportCellFlagMutation } from "./ArtworkImport/mutations/createArtworkImportCellFlagMutation"
import { BatchArtworkImportImagesMutation } from "./ArtworkImport/mutations/batchArtworkImportImagesMutation"
import { UpdateArtworkImportRowImagesMutation } from "./ArtworkImport/mutations/updateArtworkImportRowImagesMutation"
import { RemoveArtworkImportImageMutation } from "./ArtworkImport/mutations/removeArtworkImportImageMutation"
import { FeaturedFairs } from "./FeaturedFairs/featuredFairs"
import {
  updateOrderMutation,
  setOrderFulfillmentOptionMutation,
  setOrderPaymentMutation,
  submitOrderMutation,
} from "./order"
import { createBuyerOfferMutation } from "./offer/createBuyerOfferMutation"
import { updateBuyerOfferMutation } from "./offer/updateBuyerOfferMutation"
import { acceptSellerOfferMutation } from "./offer/acceptSellerOfferMutation"
import { rejectSellerOfferMutation } from "./offer/rejectSellerOfferMutation"
import { submitBuyerOfferMutation } from "./offer/submitBuyerOfferMutation"
import { CreatePartnerContactMutation } from "./partner/Settings/createPartnerContactMutation"
import { CreatePartnerLocationMutation } from "./partner/Settings/createPartnerLocationMutation"
import { UpdatePartnerContactMutation } from "./partner/Settings/updatePartnerContactMutation"
import { DeletePartnerContactMutation } from "./partner/Settings/deletePartnerContactMutation"
import { unsetOrderFulfillmentOptionMutation } from "./order/unsetOrderFulfillmentOptionMutation"
import { unsetOrderPaymentMethodMutation } from "./order/unsetOrderPaymentMethodMutation"
import { UpdatePartnerLocationMutation } from "./partner/Settings/updatePartnerLocationMutation"
import { DeletePartnerLocationMutation } from "./partner/Settings/deletePartnerLocationMutation"
import { repositionPartnerLocationsMutation } from "./partner/Settings/repositionPartnerLocations"
import { PartnerMatch } from "./match/partner"
import { CreatePartnerLocationDaySchedulesMutation } from "./partner/Settings/createPartnerLocationDaySchedulesMutation"
import { UpdatePartnerProfileImageMutation } from "./partner/Settings/updatePartnerProfileImageMutation"
import { PurchasesConnection } from "./purchases"
import { Purchase } from "./purchase"
import { updateOrderShippingAddressMutation } from "./order/updateOrderShippingAddressMutation"
import { updatePurchaseMutation } from "./Purchases/updatePurchaseMutation"
import { deletePurchaseMutation } from "./Purchases/deletePurchaseMutation"
import { createPurchaseMutation } from "./Purchases/createPurchaseMutation"
import { bulkAddArtworksToShowMutation } from "./partner/BulkOperation/bulkAddArtworksToShowMutation"
import { AIAgentTurn } from "./ai/agent"
import { createAIAgentFeedbackMutation } from "./ai/agent/createAIAgentFeedbackMutation"
import { Video } from "./video/video"
import { VideosConnection } from "./video/videosConnection"
import { createVideoMutation } from "./video/createVideoMutation"
import { updateVideoMutation } from "./video/updateVideoMutation"
import { deleteVideoMutation } from "./video/deleteVideoMutation"
import { NavigationVersion } from "./Navigation/NavigationVersion"
import { navigationGroup, navigationGroups } from "./Navigation/NavigationGroup"
import { createNavigationDraftMutation } from "./Navigation/mutations/createNavigationDraftMutation"
import { publishNavigationDraftMutation } from "./Navigation/mutations/publishNavigationDraftMutation"
import { discardNavigationDraftMutation } from "./Navigation/mutations/discardNavigationDraftMutation"
import { createNavigationItemMutation } from "./Navigation/mutations/createNavigationItemMutation"
import { updateNavigationItemMutation } from "./Navigation/mutations/updateNavigationItemMutation"
import { deleteNavigationItemMutation } from "./Navigation/mutations/deleteNavigationItemMutation"

const rootFields = {
  // artworkVersion: ArtworkVersionResolver,
  // externalPartner: ExternalPartner,
  // filterArtworksConnection: filterArtworksConnection(),
  // popularArtists: PopularArtists,
  // suggestedGenes: SuggestedGenes,
  // trendingArtists: TrendingArtists,
  agreement: Agreement,
  admin: AdminField,
  article: Article,
  articles: Articles,
  articlesConnection: ArticlesConnection,
  artist: Artist,
  artists: Artists,
  artistsConnection,
  artistSeries: ArtistSeries,
  artistSeriesConnection: ArtistSeriesConnection,
  artnetImport: ArtnetImport,
  artwork: Artwork,
  artworkAttributionClasses: ArtworkAttributionClasses,
  artworkDuplicatePair,
  artworkDuplicatePairsConnection,
  artworkFilterSuggestions,
  artworkMediums: ArtworkMediums,
  artworkImport: ArtworkImport,
  partnerConversionTemplates: PartnerConversionTemplates,
  artworkResult: ArtworkResult,
  artworks: Artworks,
  artworksByImageConnection,
  artworksConnection: filterArtworksConnection(),
  artworksForUser,
  auctionResult: AuctionResult,
  authenticationStatus,
  author: Author,
  authorsConnection: AuthorsConnection,
  bankAccount: BankAccount,
  channel,
  cities,
  city: City,
  cityGuideCities: CityGuideCities,
  collection: Collection,
  collectorProfile: CollectorProfileForUser,
  collectorProfilesConnection: CollectorProfilesConnection,
  conversation: Conversation,
  conversationsConnection: Conversations,
  creditCard: CreditCard,
  curatedTrendingArtists: CuratedTrendingArtists,
  discoverArtworks: DiscoverArtworks,
  discoveryCategoriesConnection,
  discoveryCategoryConnection,
  discoveryCategoryArtworksConnection,
  departments,
  external: externalField,
  fair: Fair,
  fairOrganizer: FairOrganizer,
  fairs: Fairs,
  fairsConnection,
  feature: Feature,
  featuredFairs: FeaturedFairs,
  featuredLinksConnection: FeaturedLinksConnection,
  featuresConnection: FeaturesConnection,
  filterPartners: FilterPartners,
  gene: Gene,
  geneFamiliesConnection: GeneFamilies,
  genes: Genes,
  heroUnitsConnection,
  heroUnit,
  highlights: HighlightsField,
  homePage: HomePage,
  homeView: HomeView,
  identityVerification: IdentityVerification,
  identityVerificationsConnection,
  invoice: Invoice,
  itinerary: Itinerary,
  itineraryStop: ItineraryStop,
  itinerariesConnection: ItinerariesConnectionField,
  job,
  jobs,
  saleAgreement: SaleAgreement,
  saleAgreementsConnection: SaleAgreementsConnection,
  location: Location,
  markdown: MarkdownContent,
  matchArtist: MatchArtist,
  matchPartner: PartnerMatch,
  matchConnection: MatchConnection,
  marketingCollection: MarketingCollection,
  marketingCollections: MarketingCollections,
  navigationGroup: navigationGroup,
  navigationGroups: navigationGroups,
  navigationVersion: NavigationVersion,
  curatedMarketingCollections: CuratedMarketingCollections,
  discoveryMarketingCollections: DiscoveryMarketingCollections,
  marketingCategories: MarketingCategories,
  instagramPost,
  instagramPostsConnection,
  emailBackfillRun: emailBackfillRun,
  supportEmailAccounts: supportEmailAccounts,
  mailchimpCampaign: mailchimpCampaign,
  mailchimpCampaignsConnection,
  crmContact,
  crmContactCustomFieldNames,
  crmContactsConnection,
  crmActivitiesConnection,
  emailMessage,
  emailSenderReview,
  emailSenderReviewsConnection,
  crmEmailIgnoreRulesConnection,
  crmContactEmail,
  crmContactEmailsConnection,
  crmContactList,
  crmContactListsConnection,
  crmContactLocation,
  crmContactLocationsConnection,
  crmContactAddress,
  crmContactAddressesConnection,
  crmPurchase,
  crmPurchasesConnection,
  me: Me,
  modelChangesConnection,
  node: ObjectIdentification.NodeField,
  notificationPreferences,
  notificationsConnection: NotificationsConnection,
  orderedSet: OrderedSet,
  orderedSets: OrderedSets,
  orderedSetsConnection: OrderedSetsConnection,
  page: Page,
  pagesConnection: PagesConnection,
  partner: Partner,
  partnerArtistDocumentsConnection: PartnerArtistDocumentsConnection,
  partnerArtworks: PartnerArtworks,
  partnerCategories: PartnerCategories,
  partnerCategory: PartnerCategory,
  partnerPermissionPresets: PartnerPermissionPresetsField,
  partnersConnection: PartnersConnection,
  partnerShowDocumentsConnection: PartnerShowDocumentsConnection,
  partnerUserNote: PartnerUserNote,
  phoneNumber: PhoneNumber,
  previewSavedSearch: PreviewSavedSearchField,
  privateViewingRoom: PrivateViewingRoom,
  profile: Profile,
  profilesConnection: Profiles,
  purchase: Purchase,
  purchasesConnection: PurchasesConnection,
  recentlySoldArtworks: RecentlySoldArtworks,
  requestLocation: RequestLocationField,
  sale: Sale,
  saleArtwork: SaleArtwork,
  saleArtworksConnection: SaleArtworksConnectionField,
  salesConnection: SalesConnectionField,
  searchConnection: Search,
  searchDropdown: SearchDropdown,
  shortcut,
  show: Show,
  shippingPreset: ShippingPreset,
  showsConnection: Shows,
  staticContent: StaticContent,
  submission: ConsignmentSubmissionField,
  system: System,
  tag: TagField,
  targetSupply: TargetSupply,
  trendingSearches: TrendingSearches,
  user: UserField,
  usersConnection: Users,
  vanityURLEntity: VanityURLEntity,
  video: Video,
  videosConnection: VideosConnection,
  viewingRoom: ViewingRoom,
  viewingRoomsConnection: ViewingRoomsConnection,
  viewingRooms: ViewingRoomConnection,
  verifyAddress: VerifyAddress,
  verifyUser: VerifyUser,
}

// FIXME: Remove type once Reaction MPv2 migration is complete
const ViewerType = new GraphQLObjectType<any, ResolverContext>({
  name: "Viewer",
  description: "A wildcard used to support complex root queries in Relay",
  fields: { ...rootFields, commerceOrders: ViewerCommerceOrders },
})

const Viewer = {
  type: ViewerType,
  description: "A wildcard used to support complex root queries in Relay",
  resolve: (x) => x,
}

export default new GraphQLSchema({
  mutation: new GraphQLObjectType<any, ResolverContext>({
    name: "Mutation",
    fields: {
      acceptPartnerAgreement: acceptPartnerAgreementMutation,
      ackTask: ackTaskMutation,
      addArtworkToPartnerList: addArtworkToPartnerListMutation,
      addArtworkToPartnerShow: addArtworkToPartnerShowMutation,
      addInstallShotToPartnerShow: addInstallShotToPartnerShowMutation,
      addItineraryStops: addItineraryStopsMutation,
      createBuyerOffer: createBuyerOfferMutation,
      updateBuyerOffer: updateBuyerOfferMutation,
      acceptSellerOffer: acceptSellerOfferMutation,
      rejectSellerOffer: rejectSellerOfferMutation,
      submitBuyerOffer: submitBuyerOfferMutation,
      addOrderedSetItem: addOrderedSetItemMutation,
      addUserRole: addUserRoleMutation,
      adminCreateFeatureFlag: createFeatureFlagMutation,
      adminDeleteFeatureFlag: deleteFeatureFlagMutation,
      adminToggleFeatureFlag: toggleFeatureFlagMutation,
      adminUpdateFeatureFlag: updateFeatureFlagMutation,
      artsyShippingOptIn: artsyShippingOptInMutation,
      artworksCollectionsBatchUpdate: artworksCollectionsBatchUpdateMutation,
      bulkAddArtworksToPartnerList: bulkAddArtworksToPartnerListMutation,
      bulkAddArtworksToShow: bulkAddArtworksToShowMutation,
      bulkDeleteArtworks: bulkDeleteArtworksMutation,
      bulkDeleteArtworksFromPartnerList: bulkDeleteArtworksFromPartnerListMutation,
      bulkUpdateArtworksMetadata: bulkUpdateArtworksMetadataMutation,
      cancelResaleSubmission: cancelResaleSubmissionMutation,
      cleanupArtnetPartner: cleanupArtnetPartnerMutation,
      confirmPassword: confirmPasswordMutation,
      copyItinerary: copyItineraryMutation,
      createImage: createImageMutation,
      commerceOptIn: commerceOptInMutation,
      commerceOptInReport: commerceOptInReportMutation,
      ...commerceMutationFields,
      createAccountRequest: createAccountRequestMutation,
      createAIAgentFeedback: createAIAgentFeedbackMutation,
      createAlert: createAlertMutation,
      createArtnetArtwork: createArtnetArtworkMutation,
      createArtnetImport: createArtnetImportMutation,
      createArtnetImportArtistAssignment: CreateArtnetImportArtistAssignmentMutation,
      createArtwork: createArtworkMutation,
      createAndSendBackupSecondFactor: createAndSendBackupSecondFactorMutation,
      createAppSecondFactor: createAppSecondFactorMutation,
      createArtist: createArtistMutation,
      createArtistStory: createArtistStoryMutation,
      createArtistStoryVideo: createArtistStoryVideoMutation,
      createArtworkImport: CreateArtworkImportMutation,
      createArtworkTemplate: CreateArtworkTemplateMutation,
      createArtworkFromTemplate: CreateArtworkFromTemplateMutation,
      createPartnerArtworkImport: CreatePartnerArtworkImportMutation,
      createBackupSecondFactors: createBackupSecondFactorsMutation,
      createBidder: createBidderMutation,
      createBidderPosition: BidderPositionMutation,
      createCanonicalArtist: createCanonicalArtistMutation,
      createCareerHighlight: createCareerHighlightMutation,
      createCatalogArtworkDocument: createCatalogArtworkDocumentMutation,
      createCityArticle: createCityArticleMutation,
      createCityVideo: createCityVideoMutation,
      createCollection: createCollectionMutation,
      createConsignmentInquiry: createConsignmentInquiryMutation,
      createConversationMessageTemplate: createConversationMessageTemplateMutation,
      createCreditCard: createCreditCardMutation,
      createFeature: CreateFeatureMutation,
      createFeaturedLink: CreateFeaturedLinkMutation,
      createGeminiEntryForAsset: CreateGeminiEntryForAsset,
      createHeroUnit: createHeroUnitMutation,
      createIdentityVerificationOverride: createIdentityVerificationOverrideMutation,
      createInvoicePayment: createInvoicePaymentMutation,
      createItinerary: createItineraryMutation,
      createItinerarySection: createItinerarySectionMutation,
      createItineraryStop: createItineraryStopMutation,
      createNavigationDraft: createNavigationDraftMutation,
      createNavigationItem: createNavigationItemMutation,
      createOrderedSet: createOrderedSetMutation,
      createPartnerContact: CreatePartnerContactMutation,
      createPartnerPermissionGrant: createPartnerPermissionGrantMutation,
      createPartnerUserNote: CreatePartnerUserNoteMutation,
      createPartnerLocation: CreatePartnerLocationMutation,
      createPartnerLocationDaySchedules: CreatePartnerLocationDaySchedulesMutation,
      createPartnerArtistDocument: createPartnerArtistDocumentMutation,
      createPartnerArtworksExport: createPartnerArtworksExportMutation,
      createPartnerList: createPartnerListMutation,
      createPartnerListFromShow: createPartnerListFromShowMutation,
      duplicatePartnerList: duplicatePartnerListMutation,
      createPartnerShow: createPartnerShowMutation,
      createPartnerShowDocument: createPartnerShowDocumentMutation,
      createPartnerShowEvent: createPartnerShowEventMutation,
      createPage: CreatePageMutation,
      createPartnerOffer: createPartnerOfferMutation,
      authorizeEmailAccount: authorizeEmailAccountMutation,
      completeEmailOAuth: completeEmailOAuthMutation,
      deleteEmailAccount: deleteEmailAccountMutation,
      refreshArtistAccentColorOptions: refreshArtistAccentColorOptionsMutation,
      refreshEmailAccountWatch: refreshEmailAccountWatchMutation,
      updateEmailAccount: updateEmailAccountMutation,
      requestEmailBackfill: requestEmailBackfillMutation,
      syncEmailAccount: syncEmailAccountMutation,
      replyToEmailMessage: replyToEmailMessageMutation,
      authorizeInstagramAccount: authorizeInstagramAccountMutation,
      completeInstagramOAuth: completeInstagramOAuthMutation,
      deleteInstagramAccount: deleteInstagramAccountMutation,
      refreshInstagramAccount: refreshInstagramAccountMutation,
      createInstagramPost: createInstagramPostMutation,
      authorizeMailchimpAccount: authorizeMailchimpAccountMutation,
      completeMailchimpOAuth: completeMailchimpOAuthMutation,
      deleteMailchimpAccount: deleteMailchimpAccountMutation,
      createMailchimpCampaign: createMailchimpCampaignMutation,
      createCRMContact: createCRMContactMutation,
      updateCRMContact: updateCRMContactMutation,
      archiveCRMContact: archiveCRMContactMutation,
      unarchiveCRMContact: unarchiveCRMContactMutation,
      createCRMContactList: createCRMContactListMutation,
      updateCRMContactList: updateCRMContactListMutation,
      deleteCRMContactList: deleteCRMContactListMutation,
      addCRMContactToList: addCRMContactToListMutation,
      addCRMContactsToList: addCRMContactsToListMutation,
      removeCRMContactFromList: removeCRMContactFromListMutation,
      createCRMEmailIgnoreRule: createCRMEmailIgnoreRuleMutation,
      deleteCRMEmailIgnoreRule: deleteCRMEmailIgnoreRuleMutation,
      removeCRMContactsFromList: removeCRMContactsFromListMutation,
      approveEmailSenderReview: approveEmailSenderReviewMutation,
      skipEmailSenderReview: skipEmailSenderReviewMutation,
      unskipEmailSenderReview: unskipEmailSenderReviewMutation,
      createCRMActivity: createCRMActivityMutation,
      updateCRMActivity: updateCRMActivityMutation,
      deleteCRMActivity: deleteCRMActivityMutation,
      createCRMContactEmail: createCRMContactEmailMutation,
      updateCRMContactEmail: updateCRMContactEmailMutation,
      deleteCRMContactEmail: deleteCRMContactEmailMutation,
      createCRMContactLocation: createCRMContactLocationMutation,
      updateCRMContactLocation: updateCRMContactLocationMutation,
      deleteCRMContactLocation: deleteCRMContactLocationMutation,
      saveCRMContactAddress: saveCRMContactAddressMutation,
      updateCRMContactAddress: updateCRMContactAddressMutation,
      deleteCRMContactAddress: deleteCRMContactAddressMutation,
      createCRMPurchase: createCRMPurchaseMutation,
      updateCRMPurchase: updateCRMPurchaseMutation,
      deleteCRMPurchase: deleteCRMPurchaseMutation,
      createBrandKit: createBrandKitMutation,
      updateBrandKit: updateBrandKitMutation,
      deleteBrandKit: deleteBrandKitMutation,
      updateBrandKitLogo: updateBrandKitLogoMutation,
      deleteBrandKitLogo: deleteBrandKitLogoMutation,
      createPartnerListPublication: createPartnerListPublicationMutation,
      deletePartnerListPublication: deletePartnerListPublicationMutation,
      publishPartnerListPublication: publishPartnerListPublicationMutation,
      unpublishPartnerListPublication: unpublishPartnerListPublicationMutation,
      updatePartnerListPublicationCoverImage: updatePartnerListPublicationCoverImageMutation,
      deletePartnerListPublicationCoverImage: deletePartnerListPublicationCoverImageMutation,
      authenticatePrivateViewingRoom: authenticatePrivateViewingRoomMutation,
      createPurchase: createPurchaseMutation,
      createResaleSubmissions: createResaleSubmissionsMutation,
      createSaleAgreement: CreateSaleAgreementMutation,
      createSmsSecondFactor: createSmsSecondFactorMutation,
      createShippingPreset: createShippingPresetMutation,
      createUserAdminNote: createUserAdminNoteMutation,
      createUserAddress: createUserAddressMutation,
      createUserInterest: createUserInterestMutation,
      createUserInterestForUser: createUserInterestForUser,
      createUserInterests: createUserInterestsMutation,
      createUserSaleProfile: createUserSaleProfileMutation,
      createUserSeenArtwork: createUserSeenArtworkMutation,
      excludeArtistFromDiscovery: excludeArtistFromDiscoveryMutation,
      createVerifiedRepresentative: createVerifiedRepresentativeMutation,
      createVideo: createVideoMutation,
      createViewingRoom: createViewingRoomMutation,
      deleteAlert: deleteAlertMutation,
      deleteArtist: deleteArtistMutation,
      deleteArtnetArtwork: deleteArtnetArtworkMutation,
      deleteArtistStory: deleteArtistStoryMutation,
      deleteArtistStoryHeaderImage: deleteArtistStoryHeaderImageMutation,
      deleteArtistStoryVideo: deleteArtistStoryVideoMutation,
      deleteNavigationItem: deleteNavigationItemMutation,
      deleteArtwork: deleteArtworkMutation,
      discardNavigationDraft: discardNavigationDraftMutation,
      deleteArtworkImport: DeleteArtworkImportMutation,
      deleteArtworkTemplate: deleteArtworkTemplateMutation,
      deleteConversationMessageTemplate: deleteConversationMessageTemplateMutation,
      detectArtworkDuplicates: detectArtworkDuplicatesMutation,
      dismissArtnetPushIssue: dismissArtnetPushIssueMutation,
      dismissArtworkDuplicatePair: dismissArtworkDuplicatePairMutation,
      duplicateCatalogArtwork: duplicateCatalogArtworkMutation,
      deleteArtworkImage: DeleteArtworkImageMutation,
      reprocessArtworkImage: ReprocessArtworkImageMutation,
      deleteBankAccount: deleteBankAccountMutation,
      deleteCareerHighlight: deleteCareerHighlightMutation,
      deleteCatalogArtworkDocument: deleteCatalogArtworkDocumentMutation,
      deleteCityArticle: deleteCityArticleMutation,
      deleteCityVideo: deleteCityVideoMutation,
      deleteCollection: deleteCollectionMutation,
      deleteConversation: deleteConversationMutation,
      deleteCreditCard: deleteCreditCardMutation,
      deleteFeature: DeleteFeatureMutation,
      deleteFeaturedLink: DeleteFeaturedLinkMutation,
      deleteHeroUnit: deleteHeroUnitMutation,
      deleteItinerary: deleteItineraryMutation,
      deleteItinerarySection: deleteItinerarySectionMutation,
      deleteItineraryStop: deleteItineraryStopMutation,
      deletePartnerList: deletePartnerListMutation,
      deletePartnerArtist: deletePartnerArtistMutation,
      deletePartnerContact: DeletePartnerContactMutation,
      deletePartnerPermissionGrant: deletePartnerPermissionGrantMutation,
      deletePartnerUserNote: DeletePartnerUserNoteMutation,
      deletePartnerArtistDocument: deletePartnerArtistDocumentMutation,
      deletePartnerLocation: DeletePartnerLocationMutation,
      deletePartnerShow: deletePartnerShowMutation,
      deletePartnerShowDocument: deletePartnerShowDocumentMutation,
      deletePartnerShowEvent: deletePartnerShowEventMutation,
      deleteShippingPreset: deleteShippingPresetMutation,
      deleteMyAccountMutation: deleteUserAccountMutation,
      deleteMyUserProfileIcon: deleteCollectorProfileIconMutation,
      deleteOrderedSet: deleteOrderedSetMutation,
      deleteOrderedSetItem: deleteOrderedSetItemMutation,
      deletePage: DeletePageMutation,
      deletePurchase: deletePurchaseMutation,
      deleteResaleSubmissionImage: deleteResaleSubmissionImageMutation,
      deleteUser: deleteUserMutation,
      deleteUserAdminNote: deleteUserAdminNoteMutation,
      deleteUserAddress: deleteUserAddressMutation,
      deleteUserInterest: deleteUserInterestMutation,
      deleteUserInterestForUser: deleteUserInterestForUser,
      deleteUserInterests: deleteUserInterestsMutation,
      deleteUserRole: deleteUserRoleMutation,
      deleteVerifiedRepresentative: deleteVerifiedRepresentativeMutation,
      deleteVideo: deleteVideoMutation,
      deleteViewingRoom: deleteViewingRoomMutation,
      deliverSecondFactor: deliverSecondFactorMutation,
      disableSecondFactor: disableSecondFactorMutation,
      distributePartnerList: distributePartnerListMutation,
      undistributePartnerList: undistributePartnerListMutation,
      dismissPartnerListSyncConfirmation: dismissPartnerListSyncConfirmationMutation,
      dislikeArtwork: dislikeArtworkMutation,
      dismissTask: dismissTaskMutation,
      enableArtOSForPartner: enableArtOSForPartnerMutation,
      enableSecondFactor: enableSecondFactorMutation,
      endSale: endSaleMutation,
      finalizeArtnetImport: finalizeArtnetImportMutation,
      followArtist: FollowArtist,
      followGene: FollowGene,
      followProfile: FollowProfile,
      followShow: FollowShow,
      linkAuthentication: linkAuthenticationMutation,
      markAllNotificationsAsRead: markAllNotificationsAsReadMutation,
      markNotificationAsRead: markNotificationAsReadMutation,
      markNotificationsAsSeen: markNotificationsAsSeenMutation,
      mergeArtists: mergeArtistsMutation,
      mergeArtworkDuplicatePair: mergeArtworkDuplicatePairMutation,
      moveArtworksBetweenPartnerLists: moveArtworksBetweenPartnerListsMutation,
      myCollectionCreateArtwork: myCollectionCreateArtworkMutation,
      myCollectionDeleteArtwork: myCollectionDeleteArtworkMutation,
      myCollectionUpdateArtwork: myCollectionUpdateArtworkMutation,
      publishItinerary: publishItineraryMutation,
      publishNavigationDraft: publishNavigationDraftMutation,
      publishViewingRoom: publishViewingRoomMutation,
      reopenArtworkDuplicatePair: reopenArtworkDuplicatePairMutation,
      removeArtworkFromPartnerList: removeArtworkFromPartnerListMutation,
      removeArtworkFromPartnerShow: removeArtworkFromPartnerShowMutation,
      removeInstallShotFromPartnerShow: removeInstallShotFromPartnerShowMutation,
      repositionArtworkImages: repositionArtworkImagesMutation,
      repositionViewingRoomArtworks: repositionViewingRoomArtworksMutation,
      repositionArtworksInPartnerShow: repositionArtworksInPartnerShowMutation,
      repositionInstallShotsInPartnerShow: repositionInstallShotsInPartnerShowMutation,
      repositionPartnerListArtworks: repositionPartnerListArtworksMutation,
      repositionPartnerArtistArtworks: repositionPartnerArtistArtworksMutation,
      repositionPartnerLocations: repositionPartnerLocationsMutation,
      recordArtworkView: recordArtworkViewMutation,
      recordGuidedTourEvent: recordGuidedTourEventMutation,
      requestCredentialsForAssetUpload: CreateAssetRequestLoader,
      requestConditionReport: requestConditionReportMutation,
      requestPriceEstimate: requestPriceEstimateMutation,
      retryArtnetPushIssue: retryArtnetPushIssueMutation,
      saveArtwork: saveArtworkMutation,
      sendConfirmationEmail: sendConfirmationEmailMutation,
      sendConversationMessage: SendConversationMessageMutation,
      sendFeedback: sendFeedbackMutation,
      sendIdentityVerificationEmail: sendIdentityVerificationEmailMutation,
      setOrderFulfillmentOption: setOrderFulfillmentOptionMutation,
      setOrderPayment: setOrderPaymentMutation,
      startIdentityVerification: startIdentityVerificationMutation,
      submitInquiryRequestMutation,
      submitOrder: submitOrderMutation,
      syncCatalogToArtwork: syncCatalogToArtworkMutation,
      transferMyCollection: transferMyCollectionMutation,
      triggerCampaign: triggerCampaignMutation,
      unlinkAuthentication: unlinkAuthenticationMutation,
      unpublishItinerary: unpublishItineraryMutation,
      unpublishViewingRoom: unpublishViewingRoomMutation,
      unsetOrderFulfillmentOption: unsetOrderFulfillmentOptionMutation,
      unsetOrderPaymentMethod: unsetOrderPaymentMethodMutation,
      updateAlert: updateAlertMutation,
      updateAppSecondFactor: updateAppSecondFactorMutation,
      updateArtist: updateArtistMutation,
      updateArtistSocials: updateArtistSocialsMutation,
      updateArtistStory: updateArtistStoryMutation,
      updateArtistStoryVideo: updateArtistStoryVideoMutation,
      updateArtnetArtwork: updateArtnetArtworkMutation,
      updateArtnetEditionSet: updateArtnetEditionSetMutation,
      updateCatalogArtwork: updateCatalogArtworkMutation,
      updateCatalogEditionSet: updateCatalogEditionSetMutation,
      updateCityArticle: updateCityArticleMutation,
      updateCityVideo: updateCityVideoMutation,
      updateConversationMessageTemplate: updateConversationMessageTemplateMutation,
      updateArtwork: updateArtworkMutation,
      generateArtworkDescription: generateArtworkDescriptionMutation,
      updateArtworkImport: UpdateArtworkImportMutation,
      updateArtworkImportRow: UpdateArtworkImportRowMutation,
      createArtworkImportArtworks: CreateArtworkImportArtworksMutation,
      createArtworkImportArtistMatch: CreateArtworkImportArtistMatchMutation,
      createArtworkImportArtistAssignment: CreateArtworkImportArtistAssignmentMutation,
      createArtworkImportCellFlag: CreateArtworkImportCellFlagMutation,
      batchArtworkImportImages: BatchArtworkImportImagesMutation,
      updateArtworkImportRowImages: UpdateArtworkImportRowImagesMutation,
      removeArtworkImportImage: RemoveArtworkImportImageMutation,
      updateCareerHighlight: updateCareerHighlightMutation,
      updateCMSLastAccessTimestamp: updateCMSLastAccessTimestampMutation,
      updateCollection: updateCollectionMutation,
      updateCollectorProfile: UpdateCollectorProfile,
      updateCollectorProfileWithID: UpdateCollectorProfileWithID,
      updateConversation: UpdateConversationMutation,
      updateFeature: UpdateFeatureMutation,
      updateFeaturedLink: UpdateFeaturedLinkMutation,
      updateHeroUnit: updateHeroUnitMutation,
      updateItinerary: updateItineraryMutation,
      updateItinerarySection: updateItinerarySectionMutation,
      updateItineraryStop: updateItineraryStopMutation,
      updateMeCollectionsMutation: updateMeCollectionsMutation,
      updateMessage: updateMessageMutation,
      updateMyPassword: updateMyPasswordMutation,
      updateMyUserProfile: UpdateMyUserProfileMutation,
      updateNavigationItem: updateNavigationItemMutation,
      updateNotificationPreferences: updateNotificationPreferencesMutation,
      updateOrder: updateOrderMutation,
      updateOrderShippingAddress: updateOrderShippingAddressMutation,
      updateOrderedSet: updateOrderedSetMutation,
      updatePage: UpdatePageMutation,
      updatePurchase: updatePurchaseMutation,
      updatePartnerContact: UpdatePartnerContactMutation,
      updatePartnerPermissionGrant: updatePartnerPermissionGrantMutation,
      updatePartnerUserNote: UpdatePartnerUserNoteMutation,
      updatePartnerLocation: UpdatePartnerLocationMutation,
      updatePartnerProfileImage: UpdatePartnerProfileImageMutation,
      updatePartnerShow: updatePartnerShowMutation,
      updateQuiz: updateQuizMutation,
      updateResaleSubmission: updateResaleSubmissionMutation,
      updateSaleAgreement: UpdateSaleAgreementMutation,
      updateSmsSecondFactor: updateSmsSecondFactorMutation,
      updateShippingPreset: updateShippingPresetMutation,
      updateInstallShotForPartnerShow: updateInstallShotForPartnerShowMutation,
      assignArtistToPartner: assignArtistToPartnerMutation,
      updatePartnerArtist: updatePartnerArtistMutation,
      updatePartnerArtistDocument: updatePartnerArtistDocumentMutation,
      updatePartnerShowDocument: updatePartnerShowDocumentMutation,
      updatePartnerShowEvent: updatePartnerShowEventMutation,
      updatePartnerList: updatePartnerListMutation,
      updatePartnerListArtworkPosition: updatePartnerListArtworkPositionMutation,
      updatePartner: updatePartnerMutation,
      updatePartnerFlags: updatePartnerFlagsMutation,
      updateProfile: updateProfileMutation,
      updateUser: updateUserMutation,
      updateUserInterest: updateUserInterestMutation,
      updateUserInterests: updateUserInterestsMutation,
      updateUserSaleProfile: updateUserSaleProfileMutation,
      updateVideo: updateVideoMutation,
      updateViewingRoom: updateViewingRoomMutation,
      updateViewingRoomArtworks: updateViewingRoomArtworksMutation,
      updateViewingRoomSubsections: updateViewingRoomSubsectionsMutation,
      updateUserAddress: updateUserAddressMutation,
      updateUserDefaultAddress: updateUserDefaultAddressMutation,
    },
  }),
  query: new GraphQLObjectType<any, ResolverContext>({
    name: "Query",
    fields: {
      ...rootFields,
      // Query only: these were never on Viewer.
      ...commerceQueryFields,
      ...priceInsightsRootFields,
      viewer: Viewer,
    },
  }),
  subscription: new GraphQLObjectType<any, ResolverContext>({
    name: "Subscription",
    fields: {
      aiAgentTurn: AIAgentTurn,
    },
  }),
  // These are for orphaned types which are types which should be in the schema,
  // but can’t be discovered by traversing the types and fields from query.
  types: [
    ArtworkVersionType,
    OrderPartyUnionType,
    PaymentMethodUnion,
    WireTransferType,
    SearchableItem,
    ArtistArtworkGridType,
    AuctionArtworkGridType,
    PartnerArtworkGridType,
    RelatedArtworkGridType,
    ShowArtworkGridType,
    ArtworkOrEditionSetType,
    SearchCriteriaLabel,
    ...homeViewSectionTypes,
    BackupSecondFactor,
    AppSecondFactor,
    SmsSecondFactor,
    BackupSecondFactors,
    UserAddressType,
    UserAddressOrErrorsUnion,
    ...commerceTypes,
  ],
  directives: specifiedDirectives.concat([
    PrincipalFieldDirective,
    OptionalFieldDirective,
    CacheableDirective,
  ]),
})
