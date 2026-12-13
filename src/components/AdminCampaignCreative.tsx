import { useCallback } from "react";
import { getAdminCampaignCreative } from "../lib/adminCampaignApi";
import { useClientResource } from "../lib/useClientResource";

export function AdminCampaignCreative({ id }: { id: string }) {
  const load = useCallback(() => getAdminCampaignCreative(id), [id]);
  const { data, loading, error } = useClientResource(load);

  if (loading) return <p role="status">Loading creative...</p>;
  if (error)
    return (
      <p className="error" role="alert">
        {error}
      </p>
    );
  if (!data?.videoUrl && !data?.imageUrl) return <p>No creative uploaded.</p>;
  return (
    <div className="admin-campaign-creative">
      {data.videoUrl && (
        <figure>
          <figcaption>Video</figcaption>
          <video src={data.videoUrl} controls preload="metadata" />
        </figure>
      )}
      {data.imageUrl && (
        <figure>
          <figcaption>Ad banner</figcaption>
          <img src={data.imageUrl} alt="Campaign banner" />
        </figure>
      )}
    </div>
  );
}
