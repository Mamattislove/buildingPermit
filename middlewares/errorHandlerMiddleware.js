import { StatusCodes } from "http-status-codes";

// Turns known Mongoose / MongoDB errors into clear 4xx responses so users
// don't see raw database messages behind a 500.
const fromDatabaseError = (err) => {
    switch (err.name) {
        case "ValidationError":
            return {
                statusCodes: StatusCodes.BAD_REQUEST,
                msg: Object.values(err.errors)
                    .map((e) => e.message)
                    .join(", "),
            };
        case "CastError":
            return {
                statusCodes: StatusCodes.BAD_REQUEST,
                msg: `invalid value for ${err.path}`,
            };
        case "VersionError":
            return {
                statusCodes: StatusCodes.CONFLICT,
                msg: "this application was changed by someone else; reload the page and try again",
            };
    }
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue || {})[0] || "value";
        return {
            statusCodes: StatusCodes.CONFLICT,
            msg: `that ${field} is already in use`,
        };
    }
    return null;
};

const errorHandlerMiddleware = (err, req, res, next) => {
    const mapped = err.statusCodes ? null : fromDatabaseError(err);

    // Unexpected errors (no status set by us) are logged so they aren't lost.
    if (!err.statusCodes && !mapped) console.log(err);

    const statusCodes =
        err.statusCodes || mapped?.statusCodes || StatusCodes.INTERNAL_SERVER_ERROR;
    const msg =
        mapped?.msg ||
        (err.statusCodes ? err.message : "something went wrong, try again later");
    res.status(statusCodes).json({ msg });
};

export default errorHandlerMiddleware;
