import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
let clientPromise = null;

function getClientPromise() {
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not set");
  }
  if (!clientPromise) {
    const client = new MongoClient(uri, { maxPoolSize: 10 });
    clientPromise = client.connect();
    // Reset so a failed connect can be retried on the next request.
    clientPromise.catch(() => {
      clientPromise = null;
    });
  }
  return clientPromise;
}

function dbNameFromUri() {
  let name = "zirox";
  try {
    const withoutProtocol = uri.replace(/^mongodb(\+srv)?:\/\//, "");
    const at = withoutProtocol.indexOf("@");
    const afterAuth = at >= 0 ? withoutProtocol.slice(at + 1) : withoutProtocol;
    const path = afterAuth.split("?")[0];
    const seg = path.replace(/^\//, "").split("/")[0];
    if (seg) name = seg;
  } catch {
    /* keep default */
  }
  return name;
}

export async function getDb() {
  const client = await getClientPromise();
  return client.db(dbNameFromUri());
}
