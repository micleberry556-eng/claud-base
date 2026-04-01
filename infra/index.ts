import * as pulumi from "@pulumi/pulumi";
import * as aws from "@pulumi/aws";
import * as synced from "@pulumi/synced-folder";
import * as path from "path";

// ---------------------------------------------------------------------------
// S3 bucket for hosting the built PWA assets
// ---------------------------------------------------------------------------
const siteBucket = new aws.s3.BucketV2("site-bucket", {
    forceDestroy: true,
});

const bucketWebsite = new aws.s3.BucketWebsiteConfigurationV2("site-bucket-website", {
    bucket: siteBucket.id,
    indexDocument: { suffix: "index.html" },
    errorDocument: { key: "index.html" }, // SPA fallback
});

// ---------------------------------------------------------------------------
// Sync the built GUI assets into the bucket
// ---------------------------------------------------------------------------
const siteFolder = new synced.S3BucketFolder("site-folder", {
    path: path.resolve(__dirname, "../gui/dist"),
    bucketName: siteBucket.bucket,
    acl: "private",
});

// ---------------------------------------------------------------------------
// CloudFront Origin Access Control (OAC) – modern replacement for OAI
// ---------------------------------------------------------------------------
const oac = new aws.cloudfront.OriginAccessControl("site-oac", {
    originAccessControlOriginType: "s3",
    signingBehavior: "always",
    signingProtocol: "sigv4",
});

// ---------------------------------------------------------------------------
// CloudFront distribution
// ---------------------------------------------------------------------------
const cdn = new aws.cloudfront.Distribution("site-cdn", {
    enabled: true,
    defaultRootObject: "index.html",
    waitForDeployment: false,

    origins: [{
        originId: siteBucket.arn,
        domainName: siteBucket.bucketRegionalDomainName,
        originAccessControlId: oac.id,
    }],

    defaultCacheBehavior: {
        targetOriginId: siteBucket.arn,
        viewerProtocolPolicy: "redirect-to-https",
        allowedMethods: ["GET", "HEAD", "OPTIONS"],
        cachedMethods: ["GET", "HEAD"],
        forwardedValues: {
            queryString: false,
            cookies: { forward: "none" },
        },
        compress: true,
        minTtl: 0,
        defaultTtl: 600,
        maxTtl: 86400,
    },

    // SPA: serve index.html for 404s so client-side routing works
    customErrorResponses: [{
        errorCode: 403,
        responseCode: 200,
        responsePagePath: "/index.html",
        errorCachingMinTtl: 10,
    }, {
        errorCode: 404,
        responseCode: 200,
        responsePagePath: "/index.html",
        errorCachingMinTtl: 10,
    }],

    restrictions: {
        geoRestriction: { restrictionType: "none" },
    },

    viewerCertificate: {
        cloudfrontDefaultCertificate: true,
    },
});

// ---------------------------------------------------------------------------
// Bucket policy – allow CloudFront OAC to read objects
// ---------------------------------------------------------------------------
const bucketPolicy = new aws.s3.BucketPolicy("site-bucket-policy", {
    bucket: siteBucket.id,
    policy: pulumi.all([siteBucket.arn, cdn.arn]).apply(([bucketArn, cdnArn]) =>
        JSON.stringify({
            Version: "2012-10-17",
            Statement: [{
                Sid: "AllowCloudFrontOAC",
                Effect: "Allow",
                Principal: { Service: "cloudfront.amazonaws.com" },
                Action: "s3:GetObject",
                Resource: `${bucketArn}/*`,
                Condition: {
                    StringEquals: {
                        "AWS:SourceArn": cdnArn,
                    },
                },
            }],
        }),
    ),
});

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------
export const bucketName = siteBucket.id;
export const cdnDomainName = cdn.domainName;
export const cdnUrl = pulumi.interpolate`https://${cdn.domainName}`;
