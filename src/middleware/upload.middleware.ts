import multer from 'multer'

export const upload = multer({
    storage: multer.memoryStorage(),
    limits:{
        fileSize: 5 * 1024 * 1024
    }
})

export const uploadImage = multer({
    storage: multer.memoryStorage(),
    limits:{
        fileSize: 5 * 1024 * 1024
    },
    fileFilter:(req, file, cb)=>{
        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ]

        if(!allowedTypes.includes(file.mimetype)){
            return cb(new Error("only images are allowed"))
        }

        cb(null, true)
    }
})

/*
req.file
originalname
mimetype img/png
buffer
size
*/ 