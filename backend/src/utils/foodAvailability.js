const foodPartnerModel = require("../models/foodpartner.model");

async function isFoodAvailable(food) {
    if (!food || food.isHidden === true) {
        return false;
    }

    const foodPartnerId =
        food.foodPartner && food.foodPartner._id
            ? food.foodPartner._id
            : food.foodPartner;

    if (!foodPartnerId) {
        return false;
    }

    const partner = await foodPartnerModel
        .findById(foodPartnerId)
        .select("status");

    if (!partner) {
        return false;
    }

    return (partner.status || "approved") === "approved";
}

module.exports = {
    isFoodAvailable
};
