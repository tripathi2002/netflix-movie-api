const CustomError = require("../utils/custom.error");

const devErrors = (res, error)=>{
    // console.log("dev")
    res.status(error.statusCode).json({
        status: error.statusCode,
        message: error.message,
        stackTrace: error.stack,
        error: error
    });
}

const castErrorHandler = (err)=> {
    // err.value is an object when the query was built with { _id: id },
    // but a plain string when the id was passed directly (findById(id)).
    const value = err.value && typeof err.value === 'object' && '_id' in err.value
        ? err.value._id
        : err.value;
    const msg = `Invalid value for ${err.path}: ${value}!`
    return new CustomError(msg, 400);
}

const duplicateKeyErrorHandler = (err)=>{
    const name = err.keyValue.name;
    const msg = `There is already a movie with name "${name}". Please use another name!`;
    return new CustomError(msg, 400);
}

const validationErrorHandler = (err)=>{
    const errors = Object.values(err.errors).map(val => val.message);
    const errorMessages = errors.join('. ');
    const msg = `Invalid input data : ${errorMessages}`;

    return new CustomError(msg, 400);
}

const handleExpiredJWT = (err) => {
    return new CustomError('JWT has expired. Please login again!', 401);
}

const handleJWTError = (err) =>{
    return new CustomError('Invalid token. Please login again!', 401);
}

const prodErrors = (res, error)=>{
    if(error.isOperational){
        res.status(error.statusCode).json({
            status: error.statusCode,
            message: error.message
        });
    } else {
        res.status(500).json({
            status: 'error',
            message: 'Something went wrong! Please try again later.'
        });
    }
}

module.exports = (error, req, res, next) => {
    error.statusCode = error.statusCode || 500; // 500 = internal server error 
    error.status = error.status || 'error';
    // console.log(error);
    // console.log("environment:: ", process.env.NODE_ENV);
    if(process.env.NODE_ENV === 'development'){
        devErrors(res, error);
    } else {
        // Any environment other than development (production, test, or unset)
        // gets the safe production response, so a request never hangs.
        // let err = {...error}; // destructuring the object
        // console.log("error: ",error);
        if(error.name === 'CastError'){
            error = castErrorHandler(error);
        }
        if(error.code === 11000 ) error = duplicateKeyErrorHandler(error);
        if(error.name === 'ValidationError') error = validationErrorHandler(error); // known as generic errors
        if(error.name === 'TokenExpiredError') error = handleExpiredJWT(error); 
        if(error.name === 'JsonWebTokenError') error = handleJWTError(error);

        prodErrors(res, error);
    }
}