import mongoose from 'mongoose';

const connections = {
  local: null,
  cloud: null,
};

export function getLocalConnection() {
  return connections.local;
}

export function getCloudConnection() {
  return connections.cloud;
}

export async function connectDatabases() {
  const localUri =
    process.env.MONGODB_LOCAL_URI || 'mongodb://127.0.0.1:27017/factory-payroll';
  const atlasUri = process.env.MONGODB_ATLAS_URI;

  try {
    connections.local = mongoose.createConnection(localUri);
    await connections.local.asPromise();
    console.log('✓ MongoDB المحلي متصل');
  } catch (err) {
    console.error('✗ فشل الاتصال بـ MongoDB المحلي:', err.message);
    throw err;
  }

  if (atlasUri && atlasUri.trim()) {
    try {
      connections.cloud = mongoose.createConnection(atlasUri);
      await connections.cloud.asPromise();
      console.log('✓ MongoDB Atlas متصل');
    } catch (err) {
      console.warn('⚠ MongoDB Atlas غير متصل:', err.message);
      connections.cloud = null;
    }
  } else {
    console.log('ℹ MONGODB_ATLAS_URI غير مُعد — التخزين المحلي فقط');
  }

  return connections;
}

/**
 * تسجيل نموذج على الاتصالين (محلي + سحابي)
 */
export function registerModel(name, schema) {
  const localModel = connections.local.model(name, schema);
  let cloudModel = null;
  if (connections.cloud) {
    cloudModel = connections.cloud.model(name, schema);
  }
  return { localModel, cloudModel };
}

/**
 * حفظ على المحلي والسحابي معاً
 */
export async function dualSave(localModel, cloudModel, doc) {
  const saved = await doc.save();

  if (cloudModel) {
    try {
      const plain = saved.toObject();
      delete plain.__v;
      await cloudModel.findOneAndUpdate({ _id: saved._id }, plain, {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      });
    } catch (err) {
      console.warn('⚠ فشل المزامنة مع Atlas:', err.message);
    }
  }

  return saved;
}

/**
 * حذف من المحلي والسحابي
 */
export async function dualDelete(localModel, cloudModel, filter) {
  await localModel.deleteOne(filter);
  if (cloudModel) {
    try {
      await cloudModel.deleteOne(filter);
    } catch (err) {
      console.warn('⚠ فشل حذف من Atlas:', err.message);
    }
  }
}

/**
 * مزامنة كاملة من المحلي إلى السحابي
 */
export async function syncLocalToCloud(localModel, cloudModel) {
  if (!cloudModel) {
    return { synced: 0, message: 'Atlas غير مُعد' };
  }

  const docs = await localModel.find({}).lean();
  let synced = 0;

  for (const doc of docs) {
    await cloudModel.findOneAndUpdate({ _id: doc._id }, doc, {
      upsert: true,
      new: true,
      setDefaultsOnInsert: true,
    });
    synced++;
  }

  return { synced, message: `تمت مزامنة ${synced} سجل` };
}
