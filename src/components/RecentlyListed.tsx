import { useQuery } from "@tanstack/react-query"
import { useMemo } from "react"
import NFTBox from "./NFTBox"
import Link from "next/link"

// Main component that uses the custom hook


interface NFTItem {
    seller: string
    nftAddress: string
    tokenId: string
    price: string
    contractAddress: string
    txHash: string
    blockNumber: string
}

interface BoughtCancelled {
    nftAddress: string
    tokenId: string
}

interface NFTQueryResponse {
    data: {
      allItemListeds: { nodes: NFTItem[] },
      allItemCanceleds: { nodes: BoughtCancelled[] },
      allItemBoughts: { nodes: BoughtCancelled[] }
    }
  }
  

const GET_RECENT_NFTS = `query AllItemListeds {
    allItemListeds(first: 20, orderBy: [BLOCK_NUMBER_DESC, TX_INDEX_DESC]) {
      nodes {
        seller
        nftAddress
        tokenId
        price
        contractAddress
        txHash
        blockNumber
      }
    }
    allItemCanceleds{
        nodes {
            tokenId
            nftAddress
        }
    }
    allItemBoughts{
        nodes {
            tokenId
            nftAddress
          }
        }
      
  }`

  async function fetchNFTS(): Promise<NFTQueryResponse> {
    const response = await fetch('/api/graphql', {
        method: "POST",
        headers: {
            "Content-type": "application/json"
        },
        "body": JSON.stringify({
            query: GET_RECENT_NFTS
        }),
    })
    
    return response.json()
    }
   
   function useRecentlyListedNFTS() {
    const {data, isLoading, error } = useQuery<NFTQueryResponse>({
        queryKey: ["recentNFTs"],
        queryFn: fetchNFTS
    })

   const NFTdatalist = useMemo(() => {
    if(!data) {
        return []
    }
    const boughtNFTs = new Set<string>()
    const canceledNFTs = new Set<string>()

    data.data.allItemBoughts.nodes.forEach((item) => {
        boughtNFTs.add(`${item.nftAddress}-${item.tokenId}`)
    })
    data.data.allItemCanceleds.nodes.forEach((item) => {
        canceledNFTs.add(`${item.nftAddress}-${item.tokenId}`)
    })

    const availableNFTs = data.data.allItemListeds.nodes.filter(item => {
        if(!item.nftAddress || !item.tokenId) return false
        const key = `${item.nftAddress}-${item.tokenId}`
        return !boughtNFTs.has(key) && !canceledNFTs.has(key)
    })
    const recentNFTs = availableNFTs.slice(0, 100)
    return recentNFTs.map(nft => ({
        seller: nft.seller,
        nftAddress: nft.nftAddress,
        tokenId: nft.tokenId,
        price: nft.price,
        contractAddress: nft.contractAddress,
        txHash: nft.txHash,
        blockNumber: nft.blockNumber
   }))
   }, [data])
   return {isLoading, NFTdatalist, error}
   }

export default function RecentlyListedNFTs() {
    const {isLoading, error, NFTdatalist} = useRecentlyListedNFTS()
    return (
        <div className="container mx-auto px-4 py-8">
            <div className="mt-8 text-center">
                <Link
                    href="/list-nft"
                    className="inline-block py-2 px-4 bg-blue-600 text-white rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                >
                    List Your NFT
                </Link>
            </div>
            <h2 className="text-2xl font-bold mb-6">Recently Listed NFTs</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {
                    NFTdatalist.map(nft => (
                        <Link href={`buy-nft/${nft.contractAddress}/${nft.tokenId}`} key={`${nft.contractAddress}-${nft.tokenId}`}>
                       <NFTBox
                        key={`${nft.contractAddress}-${nft.tokenId}`}
                        tokenId={nft.tokenId}
                        contractAddress={nft.contractAddress}
                        price={nft.price}
                         />
                         </Link>
                    ))
                }
            </div>
        </div>
    )
}